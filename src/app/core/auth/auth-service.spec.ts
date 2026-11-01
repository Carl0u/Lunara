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
  activo: true,
  debe_cambiar_contrasena: false,
  clinica: { id: 'c-1', nombre_comercial: 'Clínica Prueba' },
};

type ProfileRow = Omit<typeof PROFILE_ROW, 'clinica'> & {
  clinica: typeof PROFILE_ROW.clinica | null;
};

function fakeSupabase(options: { profile?: ProfileRow | null; signInError?: Error } = {}) {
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

  it('sin su fila (usuaria que no existe en la app) queda fuera y se cierra la sesión', async () => {
    const client = fakeSupabase({ profile: null });
    const auth = setup(client);

    expect(await auth.signIn('principal', 'clave-segura')).toBe('inactive');
    expect(client.auth.signOut).toHaveBeenCalledWith({ scope: 'local' });
    expect(auth.isSignedIn()).toBe(false);
  });

  it('una usuaria desactivada ve su fila con activo = false: queda fuera', async () => {
    const client = fakeSupabase({ profile: { ...PROFILE_ROW, activo: false } });
    const auth = setup(client);

    expect(await auth.signIn('principal', 'clave-segura')).toBe('inactive');
    expect(client.auth.signOut).toHaveBeenCalled();
  });

  it('con una contraseña temporal solo queda pendiente de cambiarla, sin clínica', async () => {
    // La base no le devuelve la clínica (app.clinica_actual() es null) hasta que la cambie
    const client = fakeSupabase({
      profile: { ...PROFILE_ROW, debe_cambiar_contrasena: true, clinica: null },
    });
    const auth = setup(client);

    expect(await auth.signIn('principal', 'Mpqr-4827-tvkz')).toBe('must-change-password');
    expect(auth.isSignedIn()).toBe(false);
    expect(auth.pendingPasswordChange()).toEqual({
      nombreUsuario: 'principal',
      nombre: 'Od. Principal (demo)',
    });
    expect(client.auth.signOut).not.toHaveBeenCalled();

    // Tras cambiarla, vuelve a entrar con la nueva y su mismo usuario
    client.from().maybeSingle.mockResolvedValueOnce({ data: PROFILE_ROW, error: null });
    expect(await auth.signInAgain('Nueva-Clave-2026')).toBe('ok');
    expect(client.auth.signInWithPassword).toHaveBeenLastCalledWith({
      email: 'principal@usuarios.lunara.invalid',
      password: 'Nueva-Clave-2026',
    });
    expect(auth.pendingPasswordChange()).toBeNull();
    expect(auth.isSignedIn()).toBe(true);
  });

  it('refleja el nombre nuevo en la sesión', async () => {
    const auth = setup(fakeSupabase());
    await auth.signIn('principal', 'clave-segura');
    auth.updateUserName('Od. Ana Prueba');
    expect(auth.session()?.usuario.nombre).toBe('Od. Ana Prueba');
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
