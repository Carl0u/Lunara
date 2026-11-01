import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { AuthService } from './auth-service';
import { pendingPasswordChangeGuard, signedInGuard, signedOutGuard } from './guards';
import { fakeAuthService } from './testing';

type Estado = 'con-sesion' | 'sin-sesion' | 'temporal';

function run(guard: typeof signedInGuard, estado: Estado): ReturnType<typeof signedInGuard> {
  const auth =
    estado === 'con-sesion'
      ? fakeAuthService()
      : fakeAuthService(
          null,
          estado === 'temporal' ? { nombreUsuario: 'ana', nombre: 'Ana' } : null,
        );
  TestBed.configureTestingModule({
    providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
  });
  return TestBed.runInInjectionContext(() => guard({} as never, {} as never));
}

function asUrl(result: ReturnType<typeof signedInGuard>): string {
  return TestBed.inject(Router).serializeUrl(result as UrlTree);
}

describe('guards de acceso', () => {
  it('sin sesión, las secciones mandan a la pantalla de ingreso', () => {
    expect(asUrl(run(signedInGuard, 'sin-sesion'))).toBe('/ingresar');
  });

  it('con sesión, las secciones se abren', () => {
    expect(run(signedInGuard, 'con-sesion')).toBe(true);
  });

  it('con sesión, la pantalla de ingreso manda al inicio', () => {
    expect(asUrl(run(signedOutGuard, 'con-sesion'))).toBe('/');
  });

  it('con una contraseña temporal, todo manda a cambiarla', () => {
    expect(asUrl(run(signedInGuard, 'temporal'))).toBe('/cambiar-contrasena');
    TestBed.resetTestingModule();
    expect(asUrl(run(signedOutGuard, 'temporal'))).toBe('/cambiar-contrasena');
    TestBed.resetTestingModule();
    expect(run(pendingPasswordChangeGuard, 'temporal')).toBe(true);
  });

  it('el cambio obligatorio no se abre sin una contraseña temporal pendiente', () => {
    expect(asUrl(run(pendingPasswordChangeGuard, 'con-sesion'))).toBe('/');
    TestBed.resetTestingModule();
    expect(asUrl(run(pendingPasswordChangeGuard, 'sin-sesion'))).toBe('/ingresar');
  });
});
