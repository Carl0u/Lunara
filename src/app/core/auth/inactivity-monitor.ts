import { DestroyRef, inject, Injectable } from '@angular/core';
import { AuthService } from './auth-service';

/** D-055: la sesión se cierra tras 4 horas sin actividad. */
export const INACTIVITY_LIMIT_MS = 4 * 60 * 60 * 1000;
export const LAST_ACTIVITY_KEY = 'lunara-ultima-actividad';

/** Cada cuánto se guarda la actividad y se revisa el límite (no hace falta más precisión). */
const TICK_MS = 60_000;
const ACTIVITY_EVENTS = ['pointerdown', 'keydown'] as const;

/**
 * Cuenta el tiempo desde el último toque o tecla, también con la app cerrada: en el navegador solo
 * guarda la hora de la última actividad (ningún dato de pacientes).
 */
@Injectable({ providedIn: 'root' })
export class InactivityMonitor {
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private lastSaved = 0;

  /** Se llama al arrancar, después de recuperar la sesión guardada. */
  async start(): Promise<void> {
    await this.checkLimit();
    this.saveActivity();

    const onActivity = () => this.saveActivity();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void this.checkLimit();
    };
    for (const event of ACTIVITY_EVENTS) {
      document.addEventListener(event, onActivity, { passive: true, capture: true });
    }
    document.addEventListener('visibilitychange', onVisible);
    const timer = setInterval(() => void this.checkLimit(), TICK_MS);

    this.destroyRef.onDestroy(() => {
      for (const event of ACTIVITY_EVENTS) {
        document.removeEventListener(event, onActivity, { capture: true });
      }
      document.removeEventListener('visibilitychange', onVisible);
      clearInterval(timer);
    });
  }

  private async checkLimit(): Promise<void> {
    // Sin almacenamiento disponible, cuenta con la última actividad de esta sesión de la app.
    const last = readLastActivity() ?? (this.lastSaved || null);
    if (this.auth.isSignedIn() && last !== null && Date.now() - last >= INACTIVITY_LIMIT_MS) {
      await this.auth.signOut();
    }
  }

  private saveActivity(): void {
    const now = Date.now();
    if (now - this.lastSaved < TICK_MS) return;
    this.lastSaved = now;
    try {
      localStorage.setItem(LAST_ACTIVITY_KEY, String(now));
    } catch {
      // Sin almacenamiento (modo privado): checkLimit usa lastSaved, en memoria.
    }
  }
}

function readLastActivity(): number | null {
  try {
    const value = Number(localStorage.getItem(LAST_ACTIVITY_KEY));
    return value > 0 ? value : null;
  } catch {
    return null;
  }
}
