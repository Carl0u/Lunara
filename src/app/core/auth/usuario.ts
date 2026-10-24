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

/** Quién está usando la app y en qué clínica. */
export interface SessionContext {
  readonly usuario: Usuario;
  readonly clinica: Clinica;
}
