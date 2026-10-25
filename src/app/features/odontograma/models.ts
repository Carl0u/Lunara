import type { Database } from '../../core/database.types';
import type { Cara } from './teeth';

export type Simbolo = Database['public']['Enums']['odontograma_simbolo'];
export type Estado = Database['public']['Enums']['odontograma_estado'];

/** Un registro de `odontograma_registro`: una marca o la anulación de una marca. */
export interface RegistroOdontograma {
  readonly id: string;
  readonly diente: number;
  readonly dienteHasta: number | null;
  readonly cara: Cara | null;
  readonly simbolo: Simbolo | null;
  readonly estado: Estado | null;
  readonly anulaA: string | null;
  /** ISO 8601 */
  readonly registradoEn: string;
  readonly autora: string | null;
}

/** Una marca vigente (no anulada ni reemplazada). */
export type Marca = RegistroOdontograma & { readonly simbolo: Simbolo };

/** Lo que se envía al marcar. */
export interface NuevaMarca {
  readonly diente: number;
  readonly dienteHasta?: number;
  readonly cara?: Cara;
  readonly simbolo: Simbolo;
  readonly estado?: Estado;
}

export type Color = 'rojo' | 'azul';
