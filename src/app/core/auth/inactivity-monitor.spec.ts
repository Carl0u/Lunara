import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth-service';
import { INACTIVITY_LIMIT_MS, InactivityMonitor, LAST_ACTIVITY_KEY } from './inactivity-monitor';
import { fakeAuthService } from './testing';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

function setup() {
  const auth = fakeAuthService();
  TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: auth }] });
  return { auth, monitor: TestBed.inject(InactivityMonitor) };
}

describe('InactivityMonitor (D-055)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-24T09:00:00-05:00'));
    localStorage.clear();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    localStorage.clear();
  });

  it('al abrir la app cierra la sesión si la última actividad fue hace 4 horas o más', async () => {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now() - INACTIVITY_LIMIT_MS));
    const { auth, monitor } = setup();

    await monitor.start();

    expect(auth.signOut).toHaveBeenCalledTimes(1);
  });

  it('al abrir la app mantiene la sesión si la última actividad fue hace menos de 4 horas', async () => {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now() - 3 * HOUR));
    const { auth, monitor } = setup();

    await monitor.start();

    expect(auth.signOut).not.toHaveBeenCalled();
    expect(auth.isSignedIn()).toBe(true);
  });

  it('con la app abierta y sin tocarla, cierra la sesión a las 4 horas', async () => {
    const { auth, monitor } = setup();
    await monitor.start();

    await vi.advanceTimersByTimeAsync(INACTIVITY_LIMIT_MS - MINUTE);
    expect(auth.signOut).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    expect(auth.signOut).toHaveBeenCalledTimes(1);
  });

  it('cada toque reinicia la cuenta: atendiendo no se cierra la sesión', async () => {
    const { auth, monitor } = setup();
    await monitor.start();

    await vi.advanceTimersByTimeAsync(3 * HOUR);
    document.dispatchEvent(new Event('pointerdown'));
    await vi.advanceTimersByTimeAsync(3 * HOUR);

    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('sin sesión abierta no hace nada', async () => {
    localStorage.setItem(LAST_ACTIVITY_KEY, String(Date.now() - 10 * HOUR));
    const { auth, monitor } = setup();
    auth.session.set(null);

    await monitor.start();

    expect(auth.signOut).not.toHaveBeenCalled();
  });
});
