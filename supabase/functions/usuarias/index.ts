// Edge Function `usuarias` (bloque 4 de D-063): crear usuarias, restablecer contraseñas, desactivar,
// reactivar y que cada una cambie su nombre y su contraseña.
// - Valida la sesión de quien llama con su token. La service_role solo vive aquí, como secreto de
//   Supabase (nunca en el frontend).
// - Los cambios de Auth los hace aquí; los de la base, las funciones SQL de la migración
//   20261101100000_usuarias.sql, que revisan permisos (misma clínica, propietaria, una misma) y dejan
//   el rastro en la auditoría con la usuaria de la sesión.
// - Responde un código de error, nunca datos personales. Los textos los pone la app.
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { MAX_PASSWORD_LENGTH, meetsRules, temporaryPassword } from './password.ts';

/** Mismo formato que el check de `usuario.nombre_usuario` y src/app/core/auth/username.ts. */
const USERNAME = /^[a-z0-9._-]{3,30}$/;
const INTERNAL_DOMAIN = 'usuarios.lunara.invalid';
const MAX_NAME_LENGTH = 80;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Se llama desde la app (otro origen). Sin cookies: la sesión va en el token.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type ErrorCode =
  | 'unauthorized'
  | 'invalid-request'
  | 'username-taken'
  | 'not-found'
  | 'own-account'
  | 'owner'
  | 'wrong-password'
  | 'same-password'
  | 'weak-password'
  | 'failed';

const STATUS: Record<ErrorCode, number> = {
  unauthorized: 401,
  'invalid-request': 400,
  'username-taken': 409,
  'not-found': 404,
  'own-account': 409,
  owner: 409,
  'wrong-password': 400,
  'same-password': 400,
  'weak-password': 400,
  failed: 500,
};

class Rejection extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}

const env = (name: string): string => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Falta la variable ${name}`);
  return value;
};

/**
 * Llave de Supabase: la nueva (`SUPABASE_SECRET_KEYS` / `SUPABASE_PUBLISHABLE_KEYS`, un JSON con la
 * llave `default`) o, si el proyecto no la tiene, la de siempre (service_role / anon).
 */
function key(keys: string, legacy: string): string {
  try {
    const parsed: unknown = JSON.parse(Deno.env.get(keys) ?? '');
    if (typeof parsed === 'object' && parsed !== null) {
      const values = parsed as Record<string, unknown>;
      const value = values['default'] ?? Object.values(values)[0];
      if (typeof value === 'string' && value) return value;
    }
  } catch {
    // Sin llaves nuevas: se usa la de siempre
  }
  return env(legacy);
}

const secretKey = () => key('SUPABASE_SECRET_KEYS', 'SUPABASE_SERVICE_ROLE_KEY');
const publishableKey = () => key('SUPABASE_PUBLISHABLE_KEYS', 'SUPABASE_ANON_KEY');

/** Cliente sin sesión guardada: cada petición es independiente. */
const client = (key: string): SupabaseClient =>
  createClient(env('SUPABASE_URL'), key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

/** Error de una función SQL de usuarias → código para la app. */
function fromDatabase(error: { code?: string } | null): void {
  if (!error) return;
  const codes: Record<string, ErrorCode> = {
    '23505': 'username-taken',
    '23514': 'invalid-request',
    P0002: 'not-found',
    LU001: 'own-account',
    LU002: 'owner',
    '42501': 'unauthorized',
  };
  throw new Rejection(codes[error.code ?? ''] ?? 'failed');
}

function text(value: unknown): string {
  if (typeof value !== 'string') throw new Rejection('invalid-request');
  return value;
}

function displayName(value: unknown): string {
  const name = text(value).trim();
  if (!name || name.length > MAX_NAME_LENGTH) throw new Rejection('invalid-request');
  return name;
}

function userId(value: unknown): string {
  const id = text(value);
  if (!UUID.test(id)) throw new Rejection('invalid-request');
  return id;
}

interface Account {
  activo: boolean;
  debe_cambiar_contrasena: boolean;
}

async function account(admin: SupabaseClient, id: string): Promise<Account | null> {
  const { data, error } = await admin
    .from('usuario')
    .select('activo, debe_cambiar_contrasena')
    .eq('id', id)
    .maybeSingle<Account>();
  if (error) throw new Rejection('failed');
  return data;
}

/** Quien pide crear o cambiar a otra usuaria debe estar activa y con su contraseña personal. */
async function requireWorking(admin: SupabaseClient, actorId: string): Promise<void> {
  const actor = await account(admin, actorId);
  if (!actor?.activo || actor.debe_cambiar_contrasena) throw new Rejection('unauthorized');
}

async function create(admin: SupabaseClient, actorId: string, body: Record<string, unknown>) {
  const username = text(body['username']).trim().toLowerCase();
  const name = displayName(body['name']);
  if (!USERNAME.test(username)) throw new Rejection('invalid-request');
  // Antes de crear la cuenta de Auth, para no crearla si quien la pide no puede
  await requireWorking(admin, actorId);

  const password = temporaryPassword();
  const { data, error } = await admin.auth.admin.createUser({
    email: `${username}@${INTERNAL_DOMAIN}`,
    password,
    email_confirm: true,
  });
  if (error) throw new Rejection(error.code === 'email_exists' ? 'username-taken' : 'failed');

  const { error: dbError } = await admin.rpc('usuaria_crear', {
    p_actor: actorId,
    p_id: data.user.id,
    p_nombre_usuario: username,
    p_nombre: name,
  });
  if (dbError) {
    // La cuenta de Auth no llegó a ser usuaria: se deshace para no dejar una cuenta suelta
    await admin.auth.admin.deleteUser(data.user.id);
    fromDatabase(dbError);
  }
  return { temporaryPassword: password };
}

async function resetPassword(
  admin: SupabaseClient,
  actorId: string,
  body: Record<string, unknown>,
) {
  const id = userId(body['userId']);
  // Primero la marca de temporal: si Auth fallara después, al entrar igual se le pide cambiarla
  fromDatabase((await admin.rpc('usuaria_restablecer', { p_actor: actorId, p_usuaria: id })).error);
  const password = temporaryPassword();
  const { error } = await admin.auth.admin.updateUserById(id, { password });
  if (error) throw new Rejection('failed');
  return { temporaryPassword: password };
}

async function setActive(
  admin: SupabaseClient,
  actorId: string,
  body: Record<string, unknown>,
  active: boolean,
) {
  const id = userId(body['userId']);
  fromDatabase(
    (
      await admin.rpc('usuaria_cambiar_estado', {
        p_actor: actorId,
        p_usuaria: id,
        p_activo: active,
      })
    ).error,
  );
  return {};
}

async function rename(admin: SupabaseClient, actorId: string, body: Record<string, unknown>) {
  const name = displayName(body['name']);
  fromDatabase((await admin.rpc('usuaria_renombrar', { p_actor: actorId, p_nombre: name })).error);
  return {};
}

/** ¿Esta contraseña abre la cuenta? Se prueba con un cliente aparte, sin tocar la sesión de la app. */
async function opens(email: string, password: string): Promise<boolean> {
  const { error } = await client(publishableKey()).auth.signInWithPassword({
    email,
    password,
  });
  if (!error) return true;
  if (error.code === 'invalid_credentials') return false;
  throw new Rejection('failed');
}

/**
 * Cada usuaria cambia la suya. Con una contraseña temporal no se pide la actual (acaba de entrar con
 * ella), pero la nueva no puede ser la temporal, que conoce quien la creó.
 */
async function changePassword(admin: SupabaseClient, actor: User, body: Record<string, unknown>) {
  const next = text(body['next']);
  if (next.length > MAX_PASSWORD_LENGTH || !meetsRules(next)) throw new Rejection('weak-password');
  const current = await account(admin, actor.id);
  if (!current?.activo || !actor.email) throw new Rejection('unauthorized');

  if (current.debe_cambiar_contrasena) {
    if (await opens(actor.email, next)) throw new Rejection('same-password');
  } else {
    const typed = text(body['current']);
    if (typed === next) throw new Rejection('same-password');
    if (!(await opens(actor.email, typed))) throw new Rejection('wrong-password');
  }

  const { error } = await admin.auth.admin.updateUserById(actor.id, { password: next });
  if (error) throw new Rejection(error.code === 'weak_password' ? 'weak-password' : 'failed');
  fromDatabase((await admin.rpc('usuaria_contrasena_cambiada', { p_actor: actor.id })).error);
  return {};
}

function handle(admin: SupabaseClient, actor: User, body: Record<string, unknown>) {
  switch (body['action']) {
    case 'create':
      return create(admin, actor.id, body);
    case 'reset-password':
      return resetPassword(admin, actor.id, body);
    case 'deactivate':
      return setActive(admin, actor.id, body, false);
    case 'reactivate':
      return setActive(admin, actor.id, body, true);
    case 'rename':
      return rename(admin, actor.id, body);
    case 'change-password':
      return changePassword(admin, actor, body);
    default:
      throw new Rejection('invalid-request');
  }
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (request.method !== 'POST') return json({ error: 'invalid-request' }, 405);

  try {
    const admin = client(secretKey());
    const token = request.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
    if (!token) throw new Rejection('unauthorized');
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) throw new Rejection('unauthorized');

    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== 'object' || body === null) throw new Rejection('invalid-request');
    return json(await handle(admin, data.user, body as Record<string, unknown>));
  } catch (error) {
    const code = error instanceof Rejection ? error.code : 'failed';
    // Sin datos personales en los logs: solo el tipo de error
    if (code === 'failed')
      console.error(
        'usuarias: error inesperado',
        error instanceof Error ? error.name : typeof error,
      );
    return json({ error: code }, STATUS[code]);
  }
});
