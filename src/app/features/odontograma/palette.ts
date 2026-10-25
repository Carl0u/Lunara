import type { Color, Estado, Simbolo } from './models';
import { colorDe } from './marks';

/** Cómo se aplica: en las caras elegidas, al diente, entre dos dientes o a la arcada. */
export type Aplicacion = 'cara' | 'diente' | 'tramo' | 'arcada';

export interface OpcionPaleta {
  readonly id: string;
  readonly simbolo: Simbolo;
  readonly estado?: Estado;
  readonly color: Color;
  readonly aplicacion: Aplicacion;
}

function opcion(simbolo: Simbolo, aplicacion: Aplicacion, estado?: Estado): OpcionPaleta {
  return { id: estado ? `${simbolo}-${estado}` : simbolo, simbolo, estado, color: colorDe(simbolo, estado ?? null), aplicacion };
}

/**
 * La paleta en dos columnas, como la leyenda del Word: rojo (por hacer) y azul (realizado). Cada
 * botón ya trae su color, así ninguna marca necesita un toque extra (RF-37).
 */
export const PALETA_ROJO: readonly OpcionPaleta[] = [
  opcion('caries', 'cara'),
  opcion('sellante_necesario', 'diente'),
  opcion('extraccion_indicada', 'diente'),
  opcion('endodoncia', 'diente', 'por_hacer'),
  opcion('corona', 'diente', 'por_hacer'),
  opcion('protesis_fija', 'tramo', 'por_hacer'),
  opcion('protesis_removible', 'tramo', 'por_hacer'),
  opcion('protesis_total', 'arcada', 'por_hacer'),
];

export const PALETA_AZUL: readonly OpcionPaleta[] = [
  opcion('obturado', 'cara'),
  opcion('sellante_realizado', 'diente'),
  opcion('perdida_caries', 'diente'),
  opcion('endodoncia', 'diente', 'realizado'),
  opcion('corona', 'diente', 'realizado'),
  opcion('protesis_fija', 'tramo', 'realizado'),
  opcion('protesis_removible', 'tramo', 'realizado'),
  opcion('protesis_total', 'arcada', 'realizado'),
];

/** La pérdida por otra causa tiene un solo estado (D-046a). */
export const PALETA_OTRA: readonly OpcionPaleta[] = [opcion('perdida_otra_causa', 'diente')];

/** Leyenda bajo el odontograma: los 12 símbolos del Word, en su color. */
export const LEYENDA: readonly OpcionPaleta[] = [
  opcion('sellante_necesario', 'diente'),
  opcion('sellante_realizado', 'diente'),
  opcion('extraccion_indicada', 'diente'),
  opcion('perdida_caries', 'diente'),
  opcion('perdida_otra_causa', 'diente'),
  opcion('endodoncia', 'diente', 'por_hacer'),
  opcion('protesis_fija', 'tramo', 'por_hacer'),
  opcion('protesis_removible', 'tramo', 'por_hacer'),
  opcion('protesis_total', 'arcada', 'por_hacer'),
  opcion('corona', 'diente', 'por_hacer'),
  opcion('obturado', 'cara'),
  opcion('caries', 'cara'),
];
