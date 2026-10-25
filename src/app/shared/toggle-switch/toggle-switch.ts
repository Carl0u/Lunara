import { Component, input, output } from '@angular/core';

/** Interruptor sí/no táctil (44 px de alto), accesible como role="switch". */
@Component({
  selector: 'app-toggle-switch',
  template: `
    <button
      type="button"
      role="switch"
      [attr.aria-checked]="checked()"
      [attr.aria-label]="ariaLabel()"
      (click)="toggled.emit()"
      class="flex min-h-11 items-center gap-3 text-left font-medium text-stone-900"
    >
      <span
        class="relative inline-flex h-7 w-12 shrink-0 rounded-full transition-colors"
        [class.bg-brand-700]="checked()"
        [class.bg-stone-300]="!checked()"
      >
        <span
          class="absolute top-1 size-5 rounded-full bg-white shadow transition-[left]"
          [class.left-6]="checked()"
          [class.left-1]="!checked()"
        ></span>
      </span>
      {{ label() }}
    </button>
  `,
})
export class ToggleSwitch {
  readonly checked = input.required<boolean>();
  readonly label = input.required<string>();
  /** Nombre accesible si el texto visible no basta (por ejemplo, "Atiende Lunes"). */
  readonly ariaLabel = input<string | null>(null);
  readonly toggled = output();
}
