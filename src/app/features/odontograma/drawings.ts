import { bandYDe, boxDe, filaExtremos, TOOTH } from './geometry';
import { colorDe, SIMBOLOS_DE_CARA } from './marks';
import type { Marca } from './models';
import { bandShapes, type Shape, toothShapes } from './shapes';
import { COLOR_HEX, FORMA } from './symbol-icon';
import { dientesEntre, filaDe } from './teeth';

/** Un grupo de figuras de un mismo color. */
export interface Drawing {
  readonly key: string;
  readonly hex: string;
  readonly shapes: readonly Shape[];
  /** Marcada en esta sesión: se dibuja con el trazo del bolígrafo. */
  readonly nueva: boolean;
}

const FORMA_DE_FRANJA = new Set(['fija', 'removible', 'total']);

/** Símbolos de diente completo (no de cara ni de franja), dibujados con el diente en (x, y). */
export function toothDrawings(
  marcas: readonly Marca[],
  diente: number,
  x: number,
  y: number,
  recientes: ReadonlySet<string>,
): Drawing[] {
  const temporal = filaDe(diente)?.temporal ?? false;
  return marcas
    .filter(
      (m) =>
        m.diente === diente &&
        !SIMBOLOS_DE_CARA.includes(m.simbolo) &&
        !FORMA_DE_FRANJA.has(FORMA[m.simbolo]),
    )
    .map((m) => ({
      key: m.id,
      hex: COLOR_HEX[colorDe(m.simbolo, m.estado)],
      shapes: toothShapes(FORMA[m.simbolo], x, y, temporal),
      nueva: recientes.has(m.id),
    }));
}

/** Prótesis en coordenadas del odontograma: una línea en la franja del lado de la oclusión. */
export function bandDrawing(m: Marca, recientes: ReadonlySet<string>): Drawing | null {
  const fila = filaDe(m.diente);
  if (!fila) return null;
  const hex = COLOR_HEX[colorDe(m.simbolo, m.estado)];
  const y = bandYDe(fila.fila);
  const nueva = recientes.has(m.id);
  if (m.simbolo === 'protesis_total') {
    const { x1, x2 } = filaExtremos(fila);
    return { key: m.id, hex, shapes: bandShapes('total', x1, x2, y), nueva };
  }
  if ((m.simbolo === 'protesis_fija' || m.simbolo === 'protesis_removible') && m.dienteHasta) {
    const [a, b] = [boxDe(m.diente)?.x ?? 0, boxDe(m.dienteHasta)?.x ?? 0].sort((p, q) => p - q);
    const forma = m.simbolo === 'protesis_fija' ? 'fija' : 'removible';
    return { key: m.id, hex, shapes: bandShapes(forma, a + TOOTH / 2, b + TOOTH / 2, y), nueva };
  }
  return null;
}

/** La prótesis pasa por este diente: la total cubre su fila; la fija y la removible, su tramo. */
export function cubreDiente(m: Marca, diente: number): boolean {
  if (m.simbolo === 'protesis_total') return filaDe(m.diente)?.fila === filaDe(diente)?.fila;
  return m.dienteHasta !== null && dientesEntre(m.diente, m.dienteHasta).includes(diente);
}
