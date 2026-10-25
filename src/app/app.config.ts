import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth-service';
import { InactivityMonitor } from './core/auth/inactivity-monitor';
import { provideRegionalSettings } from './core/regional';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // Fundido corto entre pantallas (ver ::view-transition en styles.css; sin él si se pidió menos movimiento)
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions({ skipInitialTransition: true }),
    ),
    provideRegionalSettings(),
    // Antes de la primera ruta: así los guards ya saben si hay una sesión guardada (y si venció
    // por inactividad, D-055).
    provideAppInitializer(async () => {
      const auth = inject(AuthService);
      const inactivity = inject(InactivityMonitor);
      await auth.restore();
      await inactivity.start();
    }),
    // Solo guarda en caché la app (ngsw-config.json no tiene dataGroups): nunca datos de pacientes.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
