/** Una usuaria de la clínica, como se ve en Configuración → Usuarias (mismos nombres que `usuario`). */
export interface UsuariaClinica {
  readonly id: string;
  readonly nombreUsuario: string;
  readonly nombre: string;
  readonly activo: boolean;
  readonly esPropietaria: boolean;
  /** Tiene una contraseña temporal que todavía no cambió. */
  readonly debeCambiarContrasena: boolean;
}

/**
 * Por qué la Edge Function `usuarias` no hizo el cambio (en `AppError.detail` con kind 'rejected').
 * El nombre de usuario repetido llega como 'duplicate' y la usuaria que no existe, como 'not-found'.
 */
export type UsuariasRechazo =
  | 'unauthorized'
  | 'invalid-request'
  | 'own-account'
  | 'owner'
  | 'wrong-password'
  | 'same-password'
  | 'weak-password';
