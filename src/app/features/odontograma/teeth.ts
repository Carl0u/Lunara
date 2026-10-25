import type { Database } from '../../core/database.types';

export type Cara = Database['public']['Enums']['diente_cara'];
export type Fila = 'permanente_superior' | 'temporal_superior' | 'temporal_inferior' | 'permanente_inferior';

export interface FilaOdontograma {
  readonly fila: Fila;
  /** Mitad izquierda del dibujo (lado derecho del paciente), de afuera hacia la línea media. */
  readonly izquierda: readonly number[];
  /** Mitad derecha del dibujo (lado izquierdo del paciente), de la línea media hacia afuera. */
  readonly derecha: readonly number[];
  readonly temporal: boolean;
  readonly superior: boolean;
}

/** Disposición de `odontograma-word.png` (FDI), con la arcada superior completa y el 82 corregido (D-037). */
export const FILAS: readonly FilaOdontograma[] = [
  { fila: 'permanente_superior', izquierda: [18, 17, 16, 15, 14, 13, 12, 11], derecha: [21, 22, 23, 24, 25, 26, 27, 28], temporal: false, superior: true },
  { fila: 'temporal_superior', izquierda: [55, 54, 53, 52, 51], derecha: [61, 62, 63, 64, 65], temporal: true, superior: true },
  { fila: 'temporal_inferior', izquierda: [85, 84, 83, 82, 81], derecha: [71, 72, 73, 74, 75], temporal: true, superior: false },
  { fila: 'permanente_inferior', izquierda: [48, 47, 46, 45, 44, 43, 42, 41], derecha: [31, 32, 33, 34, 35, 36, 37, 38], temporal: false, superior: false },
];

export const CARAS: readonly Cara[] = ['vestibular', 'mesial', 'oclusal', 'distal', 'lingual'];

export function filaDe(diente: number): FilaOdontograma | null {
  return FILAS.find((f) => f.izquierda.includes(diente) || f.derecha.includes(diente)) ?? null;
}

/** Incisivos y caninos (unidad 1 a 3) tienen cara incisal; el resto, oclusal. */
export function esAnterior(diente: number): boolean {
  return diente % 10 <= 3;
}

/** Cuadrantes 1, 4, 5 y 8 se dibujan a la izquierda: su cara mesial (hacia la línea media) queda a la derecha. */
function estaALaIzquierda(diente: number): boolean {
  return [1, 4, 5, 8].includes(Math.floor(diente / 10));
}

export type Posicion = 'arriba' | 'abajo' | 'izquierda' | 'derecha' | 'centro';

/**
 * Dónde se dibuja cada cara, como en el Formulario 033: vestibular hacia afuera (arriba en los
 * superiores, abajo en los inferiores), lingual o palatina hacia adentro y mesial hacia la línea media.
 */
export function posicionCara(diente: number, cara: Cara): Posicion {
  const superior = filaDe(diente)?.superior ?? true;
  const izquierda = estaALaIzquierda(diente);
  switch (cara) {
    case 'oclusal':
      return 'centro';
    case 'vestibular':
      return superior ? 'arriba' : 'abajo';
    case 'lingual':
      return superior ? 'abajo' : 'arriba';
    case 'mesial':
      return izquierda ? 'derecha' : 'izquierda';
    case 'distal':
      return izquierda ? 'izquierda' : 'derecha';
  }
}

/** Inicial de la cara: V, M, D, O o I, y P (palatina) en los superiores o L (lingual) en los inferiores. */
export function inicialCara(diente: number, cara: Cara): string {
  switch (cara) {
    case 'vestibular':
      return 'V';
    case 'mesial':
      return 'M';
    case 'distal':
      return 'D';
    case 'oclusal':
      return esAnterior(diente) ? 'I' : 'O';
    case 'lingual':
      return filaDe(diente)?.superior ? 'P' : 'L';
  }
}

/** Dientes de una fila entre dos dientes, inclusive, en el orden del dibujo (para prótesis). */
export function dientesEntre(desde: number, hasta: number): number[] {
  const fila = filaDe(desde);
  if (!fila || filaDe(hasta)?.fila !== fila.fila) return [];
  const orden = [...fila.izquierda, ...fila.derecha];
  const [a, b] = [orden.indexOf(desde), orden.indexOf(hasta)].sort((x, y) => x - y);
  return orden.slice(a, b + 1);
}
