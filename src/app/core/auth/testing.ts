import { signal } from '@angular/core';
import { AuthService } from './auth-service';
import type { SessionContext } from './usuario';

export const FAKE_SESSION: SessionContext = {
  usuario: {
    id: 'u-1',
    clinicaId: 'c-1',
    nombreUsuario: 'principal',
    nombre: 'Od. Principal (demo)',
    esPropietaria: true,
  },
  clinica: { id: 'c-1', nombreComercial: 'Clínica Prueba' },
};

/** AuthService falso para pruebas de componentes y guards. */
export function fakeAuthService(initial: SessionContext | null = FAKE_SESSION) {
  const session = signal<SessionContext | null>(initial);
  return {
    session,
    isSignedIn: () => session() !== null,
    signIn: vi.fn(),
    signOut: vi.fn(async () => session.set(null)),
  } satisfies Partial<Record<keyof AuthService, unknown>>;
}
