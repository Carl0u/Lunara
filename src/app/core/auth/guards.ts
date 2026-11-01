import { inject } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth-service';

export const LOGIN_PATH = '/ingresar';
export const CHANGE_PASSWORD_PATH = '/cambiar-contrasena';

/** Solo con sesión. La sesión guardada ya se recuperó al arrancar la app. */
export const signedInGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.isSignedIn()) return true;
  return inject(Router).parseUrl(auth.pendingPasswordChange() ? CHANGE_PASSWORD_PATH : LOGIN_PATH);
};

/** La pantalla de ingreso no se muestra si ya hay sesión. */
export const signedOutGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.isSignedIn()) return inject(Router).parseUrl('/');
  return !auth.pendingPasswordChange() || inject(Router).parseUrl(CHANGE_PASSWORD_PATH);
};

/** Cambio obligatorio: solo con una contraseña temporal pendiente de cambiar. */
export const pendingPasswordChangeGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  if (auth.pendingPasswordChange()) return true;
  return inject(Router).parseUrl(auth.isSignedIn() ? '/' : LOGIN_PATH);
};
