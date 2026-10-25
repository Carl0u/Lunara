import { TOOTH } from './geometry';
import type { Forma } from './symbol-icon';

/** Figura SVG lista para dibujar (la plantilla no calcula coordenadas). */
export type Shape =
  | { readonly tag: 'path'; readonly d: string; readonly width: number; readonly dash?: string }
  | { readonly tag: 'circle'; readonly cx: number; readonly cy: number; readonly r: number; readonly width: number }
  | { readonly tag: 'rect'; readonly x: number; readonly y: number; readonly w: number; readonly h: number; readonly width: number };

const S = TOOTH;

/** Símbolo de diente completo dibujado sobre el diente (x, y = esquina superior izquierda). */
export function toothShapes(forma: Forma, x: number, y: number, temporal: boolean): Shape[] {
  const cx = x + S / 2;
  const cy = y + S / 2;
  switch (forma) {
    case 'x':
      return [{ tag: 'path', d: `M${x + 3},${y + 3}L${x + S - 3},${y + S - 3}M${x + S - 3},${y + 3}L${x + 3},${y + S - 3}`, width: 3.5 }];
    case 'circulo-x':
      return [
        { tag: 'circle', cx, cy, r: S / 2 - 2, width: 2.5 },
        { tag: 'path', d: `M${cx - 9},${cy - 9}l18,18M${cx + 9},${cy - 9}l-18,18`, width: 2.5 },
      ];
    case 'triangulo':
      return [{ tag: 'path', d: `M${cx},${y + 5}L${x + S - 5},${y + S - 6}H${x + 5}Z`, width: 2.5 }];
    case 'corona':
      // Cuadro doble de la leyenda: un borde alrededor del diente (círculo en los temporales)
      return temporal
        ? [{ tag: 'circle', cx, cy, r: S / 2 + 3, width: 2.5 }]
        : [{ tag: 'rect', x: x - 3, y: y - 3, w: S + 6, h: S + 6, width: 2.5 }];
    case 'asterisco':
      return [{ tag: 'path', d: `M${cx},${cy - 9}v18M${cx - 8},${cy - 4.5}l16,9M${cx - 8},${cy + 4.5}l16,-9`, width: 2.5 }];
    default:
      return [];
  }
}

/** Prótesis en la franja de la fila: □---□ fija, (---) removible, ═ total. */
export function bandShapes(forma: 'fija' | 'removible' | 'total', x1: number, x2: number, y: number): Shape[] {
  switch (forma) {
    case 'fija':
      return [
        { tag: 'rect', x: x1 - 4, y: y - 4, w: 8, h: 8, width: 2.5 },
        { tag: 'rect', x: x2 - 4, y: y - 4, w: 8, h: 8, width: 2.5 },
        { tag: 'path', d: `M${x1 + 5},${y}H${x2 - 5}`, width: 2.5, dash: '5 4' },
      ];
    case 'removible':
      return [
        { tag: 'path', d: `M${x1 - 2},${y - 6}q-6,6 0,12`, width: 2.5 },
        { tag: 'path', d: `M${x2 + 2},${y - 6}q6,6 0,12`, width: 2.5 },
        { tag: 'path', d: `M${x1 + 2},${y}H${x2 - 2}`, width: 2.5, dash: '5 4' },
      ];
    case 'total':
      return [
        { tag: 'path', d: `M${x1},${y - 3}H${x2}`, width: 3 },
        { tag: 'path', d: `M${x1},${y + 3}H${x2}`, width: 3 },
      ];
  }
}
