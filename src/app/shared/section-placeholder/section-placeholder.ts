import { Component, input } from '@angular/core';
import { SECTION_PLACEHOLDER_TEXTS } from './texts';

/**
 * Página provisional de una sección que todavía no se construye. Recibe el título por la ruta;
 * dentro de una pestaña (sin título) muestra solo el aviso.
 */
@Component({
  selector: 'app-section-placeholder',
  template: `
    @if (heading(); as title) {
      <h1 class="text-2xl font-semibold tracking-tight text-stone-900 md:text-3xl">{{ title }}</h1>
    }
    <p class="mt-2 text-stone-600">{{ texts.underConstruction }}</p>
  `,
})
export class SectionPlaceholder {
  readonly heading = input<string | null>(null);
  protected readonly texts = SECTION_PLACEHOLDER_TEXTS;
}
