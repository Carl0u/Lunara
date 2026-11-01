import { TestBed } from '@angular/core/testing';
import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';
import { AppError } from '../../core/app-error';
import { SUPABASE, type LunaraSupabaseClient } from '../../core/supabase';
import { usuariasErrorMessage } from './error-message';
import { USUARIAS_TEXTS } from './texts';
import { UsuariasService } from './usuarias-service';

/** Respuesta de error de la Edge Function como la entrega supabase-js. */
function httpError(status: number, codigo: string): FunctionsHttpError {
  return new FunctionsHttpError(
    new Response(JSON.stringify({ error: codigo }), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

function setup(respuesta: { data: unknown; error: unknown }) {
  const invoke = vi.fn(async () => respuesta);
  const lista = {
    order: vi.fn(() => lista),
    then: (resolver: (r: unknown) => unknown) => resolver(respuestaLista),
  };
  const respuestaLista = {
    data: [
      {
        id: 'u-1',
        nombre_usuario: 'principal',
        nombre: 'Od. Principal',
        activo: true,
        es_propietaria: true,
        debe_cambiar_contrasena: false,
      },
    ],
    error: null,
  };
  const client = {
    functions: { invoke },
    from: vi.fn(() => ({ select: vi.fn(() => lista) })),
  };
  TestBed.configureTestingModule({
    providers: [{ provide: SUPABASE, useValue: client as unknown as LunaraSupabaseClient }],
  });
  return { service: TestBed.inject(UsuariasService), invoke, lista };
}

async function errorOf(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('No falló');
}

describe('UsuariasService', () => {
  it('lee las usuarias de la tabla, la propietaria primero, con los nombres del dominio', async () => {
    const { service, lista } = setup({ data: null, error: null });
    expect(await service.list()).toEqual([
      {
        id: 'u-1',
        nombreUsuario: 'principal',
        nombre: 'Od. Principal',
        activo: true,
        esPropietaria: true,
        debeCambiarContrasena: false,
      },
    ]);
    expect(lista.order.mock.calls[0]).toEqual(['es_propietaria', { ascending: false }]);
  });

  it('crea con la Edge Function y devuelve la contraseña temporal', async () => {
    const { service, invoke } = setup({
      data: { temporaryPassword: 'Mpqr-4827-tvkz' },
      error: null,
    });
    expect(await service.create('ana', 'Od. Ana')).toBe('Mpqr-4827-tvkz');
    expect(invoke).toHaveBeenCalledWith('usuarias', {
      body: { action: 'create', username: 'ana', name: 'Od. Ana' },
    });
  });

  it('desactiva y reactiva con la acción que corresponde', async () => {
    const { service, invoke } = setup({ data: {}, error: null });
    await service.setActive('u-2', false);
    await service.setActive('u-2', true);
    expect(invoke.mock.calls.map((c) => (c as unknown[])[1])).toEqual([
      { body: { action: 'deactivate', userId: 'u-2' } },
      { body: { action: 'reactivate', userId: 'u-2' } },
    ]);
  });

  it('traduce los errores de la Edge Function al modelo de la app', async () => {
    const usado = await errorOf(
      setup({ data: null, error: httpError(409, 'username-taken') }).service.create('ana', 'Ana'),
    );
    expect(usado).toEqual(new AppError('duplicate'));
    expect(usuariasErrorMessage(usado)).toBe(USUARIAS_TEXTS.errors.usernameTaken);

    TestBed.resetTestingModule();
    const propietaria = await errorOf(
      setup({ data: null, error: httpError(409, 'owner') }).service.setActive('u-1', false),
    );
    expect(propietaria).toMatchObject({ kind: 'rejected', detail: 'owner' });
    expect(usuariasErrorMessage(propietaria)).toBe(USUARIAS_TEXTS.errors.rejected.owner);

    TestBed.resetTestingModule();
    const raro = await errorOf(
      setup({ data: null, error: httpError(500, 'algo-nuevo') }).service.rename('Ana'),
    );
    expect(raro).toMatchObject({ kind: 'failed' });

    TestBed.resetTestingModule();
    const sinRed = await errorOf(
      setup({
        data: null,
        error: new FunctionsFetchError(new TypeError('Failed to fetch')),
      }).service.resetPassword('u-2'),
    );
    expect(usuariasErrorMessage(sinRed)).toBe(USUARIAS_TEXTS.errors.offline);
  });

  it('el cambio de contraseña manda la actual solo cuando se pide', async () => {
    const { service, invoke } = setup({ data: {}, error: null });
    await service.changePassword('Nueva-Clave-2026');
    await service.changePassword('Otra-Clave-2026', 'Nueva-Clave-2026');
    expect(invoke.mock.calls.map((c) => (c as unknown[])[1])).toEqual([
      { body: { action: 'change-password', next: 'Nueva-Clave-2026', current: undefined } },
      { body: { action: 'change-password', next: 'Otra-Clave-2026', current: 'Nueva-Clave-2026' } },
    ]);
  });
});
