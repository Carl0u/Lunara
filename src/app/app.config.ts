import {
  ApplicationConfig,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { AuthService } from './core/auth/auth-service';
import { provideRegionalSettings } from './core/regional';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding()),
    provideRegionalSettings(),
    // Antes de la primera ruta: así los guards ya saben si hay una sesión guardada.
    provideAppInitializer(() => inject(AuthService).restore()),
    // Solo guarda en caché la app (ngsw-config.json no tiene dataGroups): nunca datos de pacientes.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
