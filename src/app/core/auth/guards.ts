import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth-service';

export const LOGIN_PATH = '/ingresar';

/** Solo con sesión. La sesión guardada ya se recuperó al arrancar la app. */
export const signedInGuard: CanActivateFn = () =>
  inject(AuthService).isSignedIn() || inject(Router).parseUrl(LOGIN_PATH);

/** La pantalla de ingreso no se muestra si ya hay sesión. */
export const signedOutGuard: CanActivateFn = () =>
  !inject(AuthService).isSignedIn() || inject(Router).parseUrl('/');
