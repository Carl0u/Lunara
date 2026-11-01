/** Modelos de dominio (mismos nombres que las tablas, en camelCase). */
export interface Clinica {
  readonly id: string;
  readonly nombreComercial: string;
}

export interface Usuario {
  readonly id: string;
  readonly clinicaId: string;
  readonly nombreUsuario: string;
  readonly nombre: string;
  readonly esPropietaria: boolean;
}

/** Usuaria que entró con una contraseña temporal y todavía no la cambió. */
export interface PendingPasswordChange {
  readonly nombreUsuario: string;
  readonly nombre: string;
}

/** Quién está usando la app y en qué clínica. */
export interface SessionContext {
  readonly usuario: Usuario;
  readonly clinica: Clinica;
}
