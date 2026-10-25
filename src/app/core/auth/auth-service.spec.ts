import { TestBed } from '@angular/core/testing';
import { AuthApiError } from '@supabase/supabase-js';
import { SUPABASE, type LunaraSupabaseClient } from '../supabase';
import { AuthService } from './auth-service';

const PROFILE_ROW = {
  id: 'u-1',
  clinica_id: 'c-1',
  nombre_usuario: 'principal',
  nombre: 'Od. Principal (demo)',
  es_propietaria: true,
  clinica: { id: 'c-1', nombre_comercial: 'Clínica Prueba' },
};

function fakeSupabase(options: { profile?: typeof PROFILE_ROW | null; signInError?: Error } = {}) {
  const query = {
    select: vi.fn(() => query),
    eq: vi.fn(() => query),
    maybeSingle: vi.fn(async () => ({
      data: options.profile === undefined ? PROFILE_ROW : options.profile,
      error: null,
    })),
  };
  const client = {
    auth: {
      onAuthStateChange: vi.fn(),
      getSession: vi.fn(async () => ({ data: { session: null } })),
      signInWithPassword: vi.fn(async () =>
        options.signInError
          ? { data: { user: null, session: null }, error: options.signInError }
          : { data: { user: { id: 'u-1' } }, error: null },
      ),
      signOut: vi.fn(async () => ({ error: null })),
    },
    from: vi.fn(() => query),
  };
  return client;
}

function setup(client: ReturnType<typeof fakeSupabase>): AuthService {
  TestBed.configureTestingModule({
    providers: [{ provide: SUPABASE, useValue: client as unknown as LunaraSupabaseClient }],
  });
  return TestBed.inject(AuthService);
}

describe('AuthService', () => {
  it('ingresa con el usuario convertido en correo interno y carga usuaria y clínica', async () => {
    const client = fakeSupabase();
    const auth = setup(client);

    expect(await auth.signIn('  Principal ', 'clave-segura')).toBe('ok');

    expect(client.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'principal@usuarios.lunara.invalid',
      password: 'clave-segura',
    });
    expect(auth.session()?.usuario.nombre).toBe('Od. Principal (demo)');
    expect(auth.session()?.clinica.nombreComercial).toBe('Clínica Prueba');
    expect(auth.isSignedIn()).toBe(true);
  });

  it('distingue credenciales incorrectas, usuaria sin confirmar y fallo de conexión', async () => {
    const invalid = new AuthApiError('Invalid login credentials', 400, 'invalid_credentials');
    expect(await setup(fakeSupabase({ signInError: invalid })).signIn('principal', 'x')).toBe(
      'invalid-credentials',
    );

    TestBed.resetTestingModule();
    const unconfirmed = new AuthApiError('Email not confirmed', 400, 'email_not_confirmed');
    expect(await setup(fakeSupabase({ signInError: unconfirmed })).signIn('suplente', 'x')).toBe(
      'unconfirmed',
    );

    TestBed.resetTestingModule();
    const offline = new Error('Failed to fetch');
    expect(await setup(fakeSupabase({ signInError: offline })).signIn('principal', 'x')).toBe(
      'failed',
    );
  });

  it('no llama a Supabase si el usuario tiene caracteres no permitidos', async () => {
    const client = fakeSupabase();
    expect(await setup(client).signIn('ana@clinica', 'x')).toBe('invalid-credentials');
    expect(client.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('una usuaria desactivada (RLS no le devuelve su fila) queda fuera y se cierra la sesión', async () => {
    const client = fakeSupabase({ profile: null });
    const auth = setup(client);

    expect(await auth.signIn('principal', 'clave-segura')).toBe('inactive');
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(auth.isSignedIn()).toBe(false);
  });

  it('recupera la sesión guardada al abrir la app (D-040)', async () => {
    const client = fakeSupabase();
    client.auth.getSession.mockResolvedValueOnce({
      data: { session: { user: { id: 'u-1' } } },
    } as never);
    const auth = setup(client);

    await auth.restore();

    expect(auth.isSignedIn()).toBe(true);
  });
});
