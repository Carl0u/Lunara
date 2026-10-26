import type { Database } from '../../core/database.types';

export type AccionAuditoria = Database['public']['Enums']['auditoria_accion'];

/** Una fila de `auditoria` (mismos nombres en camelCase). */
export interface EntradaAuditoria {
  readonly id: number;
  /** ISO 8601 */
  readonly registradoEn: string;
  /** Nombre de quien lo hizo; null si fue desde el panel de Supabase. */
  readonly usuaria: string | null;
  readonly paciente: {
    readonly id: string;
    readonly nombre: string;
    readonly numeroHistoria: number;
  } | null;
  readonly tabla: string;
  readonly accion: AccionAuditoria;
  /**
   * Editar: { columna: { antes, despues } }. Marcar o anular: el diente y el símbolo. Firmar: el tipo.
   * Los valores no se muestran en pantalla, solo qué campos cambiaron.
   */
  readonly detalle: Readonly<Record<string, unknown>> | null;
}

export interface PaginaAuditoria {
  readonly entradas: readonly EntradaAuditoria[];
  /** Hay entradas más antiguas: se piden con el id de la última. */
  readonly hayMas: boolean;
}
