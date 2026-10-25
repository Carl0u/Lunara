import { Component, computed, input } from '@angular/core';
import type { Color, Simbolo } from './models';

export const COLOR_HEX: Record<Color, string> = { rojo: '#dc2626', azul: '#2563eb' };

/** Forma de cada símbolo; el color lo da el estado (rojo o azul). */
export type Forma = 'circulo' | 'asterisco' | 'x' | 'circulo-x' | 'triangulo' | 'corona' | 'fija' | 'removible' | 'total';

export const FORMA: Record<Simbolo, Forma> = {
  caries: 'circulo',
  obturado: 'circulo',
  sellante_necesario: 'asterisco',
  sellante_realizado: 'asterisco',
  extraccion_indicada: 'x',
  perdida_caries: 'x',
  perdida_otra_causa: 'circulo-x',
  endodoncia: 'triangulo',
  corona: 'corona',
  protesis_fija: 'fija',
  protesis_removible: 'removible',
  protesis_total: 'total',
};

/** Dibujo de un símbolo de la leyenda (ver simbologia-odontograma.png), para la paleta y la leyenda. */
@Component({
  selector: 'app-symbol-icon',
  host: { class: 'inline-block shrink-0' },
  template: `
    <svg viewBox="0 0 28 28" [attr.width]="size()" [attr.height]="size()" aria-hidden="true">
      <g [attr.stroke]="hex()" fill="none" stroke-width="2.4" stroke-linecap="round">
        @switch (forma()) {
          @case ('circulo') {
            <circle cx="14" cy="14" r="8" stroke-width="4" />
          }
          @case ('asterisco') {
            <path d="M14 5v18M6.2 9.5l15.6 9M6.2 18.5l15.6-9" />
          }
          @case ('x') {
            <path d="M6 6l16 16M22 6L6 22" stroke-width="3" />
          }
          @case ('circulo-x') {
            <circle cx="14" cy="14" r="10" />
            <path d="M9 9l10 10M19 9L9 19" />
          }
          @case ('triangulo') {
            <path d="M14 5L24 22H4Z" stroke-linejoin="round" />
          }
          @case ('corona') {
            <rect x="4" y="4" width="20" height="20" />
            <rect x="10" y="10" width="8" height="8" [attr.fill]="hex()" />
          }
          @case ('fija') {
            <rect x="2" y="11" width="6" height="6" />
            <rect x="20" y="11" width="6" height="6" />
            <path d="M9 14h10" stroke-dasharray="2 2" />
          }
          @case ('removible') {
            <path d="M6 7q-4 7 0 14M22 7q4 7 0 14" />
            <path d="M8 14h12" stroke-dasharray="2 2" />
          }
          @case ('total') {
            <path d="M3 11h22M3 17h22" stroke-width="3" />
          }
        }
      </g>
    </svg>
  `,
})
export class SymbolIcon {
  readonly simbolo = input.required<Simbolo>();
  readonly color = input.required<Color>();
  readonly size = input(24);
  protected readonly forma = computed(() => FORMA[this.simbolo()]);
  protected readonly hex = computed(() => COLOR_HEX[this.color()]);
}
