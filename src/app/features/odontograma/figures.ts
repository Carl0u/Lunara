import { Component, input } from '@angular/core';
import type { Drawing } from './drawings';

/**
 * Figuras de un símbolo del odontograma dentro de un `<g>` que pone el color. Lo usan el odontograma
 * y el diente grande del panel, así una marca se ve y se anima igual en los dos.
 * Una marca recién hecha se dibuja como trazo de bolígrafo (salvo las líneas punteadas).
 */
@Component({
  selector: 'g[app-figures]',
  template: `
    @for (s of drawing().shapes; track $index) {
      @switch (s.tag) {
        @case ('path') {
          <svg:path
            [attr.d]="s.d"
            [attr.stroke-width]="s.width * grosor()"
            [attr.stroke-dasharray]="s.dash ?? null"
            [attr.pathLength]="drawing().nueva && !s.dash ? 1 : null"
            [class.trazo]="drawing().nueva && !s.dash"
          />
        }
        @case ('circle') {
          <svg:circle
            [attr.cx]="s.cx"
            [attr.cy]="s.cy"
            [attr.r]="s.r"
            [attr.stroke-width]="s.width * grosor()"
            [attr.pathLength]="drawing().nueva ? 1 : null"
            [class.trazo]="drawing().nueva"
          />
        }
        @case ('rect') {
          <svg:rect
            [attr.x]="s.x"
            [attr.y]="s.y"
            [attr.width]="s.w"
            [attr.height]="s.h"
            [attr.stroke-width]="s.width * grosor()"
            [attr.pathLength]="drawing().nueva ? 1 : null"
            [class.trazo]="drawing().nueva"
          />
        }
      }
    }
  `,
  host: {
    fill: 'none',
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    '[attr.stroke]': 'drawing().hex',
  },
  styles: `
    /* pathLength = 1: el trazo se dibuja de 0 a 1 */
    .trazo {
      stroke-dasharray: 1;
      animation: trazo 340ms var(--ease-llegada) both;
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
      .trazo {
        animation: aparecer 200ms ease-out both;
      }
    }
  `,
})
export class Figures {
  readonly drawing = input.required<Drawing>();
  /** Multiplica el grosor del trazo: el diente grande del panel va a mayor escala y lo afina. */
  readonly grosor = input(1);
}
