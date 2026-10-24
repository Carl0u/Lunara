import { Component, input } from '@angular/core';
import { SECTION_PLACEHOLDER_TEXTS } from './texts';

/** Página provisional de una sección que todavía no se construye. Recibe el título por la ruta. */
@Component({
  selector: 'app-section-placeholder',
  template: `
    <h1 class="text-2xl font-semibold text-stone-900">{{ heading() }}</h1>
    <p class="mt-2 text-stone-600">{{ texts.underConstruction }}</p>
  `,
})
export class SectionPlaceholder {
  readonly heading = input.required<string>();
  protected readonly texts = SECTION_PLACEHOLDER_TEXTS;
}
