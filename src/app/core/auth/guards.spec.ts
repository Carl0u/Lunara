import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { AuthService } from './auth-service';
import { signedInGuard, signedOutGuard } from './guards';
import { fakeAuthService } from './testing';

function run(guard: typeof signedInGuard, signedIn: boolean): ReturnType<typeof signedInGuard> {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: AuthService, useValue: fakeAuthService(signedIn ? undefined : null) },
    ],
  });
  return TestBed.runInInjectionContext(() => guard({} as never, {} as never));
}

function asUrl(result: ReturnType<typeof signedInGuard>): string {
  return TestBed.inject(Router).serializeUrl(result as UrlTree);
}

describe('guards de acceso', () => {
  it('sin sesión, las secciones mandan a la pantalla de ingreso', () => {
    expect(asUrl(run(signedInGuard, false))).toBe('/ingresar');
  });

  it('con sesión, las secciones se abren', () => {
    expect(run(signedInGuard, true)).toBe(true);
  });

  it('con sesión, la pantalla de ingreso manda al inicio', () => {
    expect(asUrl(run(signedOutGuard, true))).toBe('/');
  });
});
