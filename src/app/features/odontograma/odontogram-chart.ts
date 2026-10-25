import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { describeMarca } from './describe';
import {
  bandYDe,
  boxDe,
  CHART_HEIGHT,
  CHART_WIDTH,
  facePaths,
  filaExtremos,
  LABELS,
  MIDLINE_X,
  TOOTH,
  TOOTH_BOXES,
} from './geometry';
import { colorDe, SIMBOLOS_DE_CARA } from './marks';
import type { Marca } from './models';
import { LEYENDA } from './palette';
import { bandShapes, type Shape, toothShapes } from './shapes';
import { COLOR_HEX, FORMA, SymbolIcon } from './symbol-icon';
import { dientesEntre, filaDe, type Cara } from './teeth';
import { ODONTOGRAM_TEXTS } from './texts';

interface FaceView {
  readonly cara: Cara;
  readonly path: string;
  readonly fill: string;
}

/** Un grupo de figuras de un mismo color. */
interface Drawing {
  readonly key: string;
  readonly hex: string;
  readonly shapes: readonly Shape[];
  /** Marcada en esta sesión: se dibuja con el trazo del bolígrafo. */
  readonly nueva: boolean;
}

interface ToothView {
  readonly diente: number;
  readonly cx: number;
  readonly numberY: number;
  readonly faces: readonly FaceView[];
  readonly drawings: readonly Drawing[];
  readonly label: string;
  readonly selected: boolean;
  /** Área táctil: el diente y su número, con un margen */
  readonly hit: { readonly x: number; readonly y: number; readonly w: number; readonly h: number };
}

const EMPTY_FACE = '#ffffff';
const HIT_PAD = 3;

/** Marcas que se ven en un diente: las suyas y las prótesis que lo abarcan. */
function enElDiente(marcas: readonly Marca[], diente: number): Marca[] {
  return marcas.filter(
    (m) =>
      m.diente === diente ||
      (m.dienteHasta !== null && dientesEntre(m.diente, m.dienteHasta).includes(diente)),
  );
}

/** Dibujo del odontograma, fiel a `odontograma-word.png` (D-016, D-037). Solo muestra y avisa toques. */
@Component({
  selector: 'app-odontogram-chart',
  imports: [NgTemplateOutlet, SymbolIcon],
  templateUrl: './odontogram-chart.html',
  styles: `
    /* Foco visible en los dientes para quien usa teclado: el borde del área táctil se marca */
    [data-diente]:focus-visible > rect:first-child {
      stroke: var(--color-brand-700);
      stroke-width: 3;
      fill: var(--color-brand-50);
    }
    /* La cara se tiñe como tinta al marcarla con el bolígrafo rojo o azul */
    path[data-cara] {
      transition: fill 320ms var(--ease-llegada);
    }
    /* Un símbolo recién marcado se dibuja como un trazo (pathLength = 1) */
    .trazo {
      stroke-dasharray: 1;
      animation: trazo 340ms var(--ease-llegada) both;
    }
    .recien {
      animation: aparecer 240ms ease-out both;
    }
    @keyframes trazo {
      from {
        stroke-dashoffset: 1;
      }
      to {
        stroke-dashoffset: 0;
      }
    }
    @keyframes aparecer {
      from {
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      path[data-cara] {
        transition: none;
      }
      .trazo {
        animation: aparecer 200ms ease-out both;
      }
    }
  `,
})
export class OdontogramChart {
  readonly marcas = input.required<readonly Marca[]>();
  /** Diente abierto en el panel o pilar inicial de una prótesis. */
  readonly selected = input<number | null>(null);
  readonly showLegend = input(true);
  /** Marcas hechas en esta sesión: solo ellas se dibujan con el trazo (lo ya guardado aparece quieto). */
  readonly recientes = input<ReadonlySet<string>>(new Set());
  readonly toothTap = output<number>();

  protected readonly texts = ODONTOGRAM_TEXTS;
  protected readonly viewBox = `0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`;
  protected readonly labels = LABELS;
  protected readonly midline = { x: MIDLINE_X, y2: CHART_HEIGHT - 4 };
  protected readonly leyenda = LEYENDA;

  protected readonly teeth = computed<ToothView[]>(() => {
    const marcas = this.marcas();
    const selected = this.selected();
    const recientes = this.recientes();
    return TOOTH_BOXES.map((box) => {
      // Las prótesis se dibujan en la franja de la fila, no sobre el diente
      const propias = marcas.filter(
        (m) => m.diente === box.diente && !FORMA_DE_FRANJA.has(FORMA[m.simbolo]),
      );
      const deCara = new Map(
        propias
          .filter((m) => SIMBOLOS_DE_CARA.includes(m.simbolo))
          .map((m) => [m.cara, COLOR_HEX[colorDe(m.simbolo, m.estado)]]),
      );
      const top = Math.min(box.y, box.numberY - 12);
      const bottom = Math.max(box.y + TOOTH, box.numberY + 4);
      return {
        diente: box.diente,
        cx: box.x + TOOTH / 2,
        numberY: box.numberY,
        faces: facePaths(box.diente, box.fila.temporal, box.x, box.y, TOOTH).map((f) => ({
          ...f,
          fill: deCara.get(f.cara) ?? EMPTY_FACE,
        })),
        drawings: propias
          .filter((m) => !SIMBOLOS_DE_CARA.includes(m.simbolo))
          .map((m) => ({
            key: m.id,
            hex: COLOR_HEX[colorDe(m.simbolo, m.estado)],
            shapes: toothShapes(FORMA[m.simbolo], box.x, box.y, box.fila.temporal),
            nueva: recientes.has(m.id),
          })),
        label: ODONTOGRAM_TEXTS.toothLabel(
          box.diente,
          enElDiente(marcas, box.diente).map(describeMarca).join(', '),
        ),
        selected: selected === box.diente,
        hit: {
          x: box.x - HIT_PAD,
          y: top - HIT_PAD,
          w: TOOTH + 2 * HIT_PAD,
          h: bottom - top + 2 * HIT_PAD,
        },
      };
    });
  });

  /** Prótesis: una línea en la franja del lado de la oclusión de cada fila. */
  protected readonly bands = computed<Drawing[]>(() => {
    const recientes = this.recientes();
    return this.marcas().flatMap((m): Drawing[] => {
      const fila = filaDe(m.diente);
      if (!fila) return [];
      const color = COLOR_HEX[colorDe(m.simbolo, m.estado)];
      const y = bandYDe(fila.fila);
      const nueva = recientes.has(m.id);
      if (m.simbolo === 'protesis_total') {
        const { x1, x2 } = filaExtremos(fila);
        return [{ key: m.id, hex: color, shapes: bandShapes('total', x1, x2, y), nueva }];
      }
      if ((m.simbolo === 'protesis_fija' || m.simbolo === 'protesis_removible') && m.dienteHasta) {
        const [a, b] = [boxDe(m.diente)?.x ?? 0, boxDe(m.dienteHasta)?.x ?? 0].sort(
          (p, q) => p - q,
        );
        const forma = m.simbolo === 'protesis_fija' ? 'fija' : 'removible';
        return [
          {
            key: m.id,
            hex: color,
            shapes: bandShapes(forma, a + TOOTH / 2, b + TOOTH / 2, y),
            nueva,
          },
        ];
      }
      return [];
    });
  });

  protected tap(diente: number): void {
    this.toothTap.emit(diente);
  }
}

const FORMA_DE_FRANJA = new Set(['fija', 'removible', 'total']);
