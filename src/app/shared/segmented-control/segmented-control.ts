import { Component, forwardRef, input, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from '@angular/forms';

export type SegmentValue = string | number | boolean;

export interface SegmentOption {
  readonly value: SegmentValue;
  readonly label: string;
}

/**
 * Botones juntos para elegir una opción (Sí/No, 0-1-2-3, Leve/Moderada/Severa), de 44 px o más.
 * Tocar otra vez la opción elegida la quita: la respuesta vuelve a "sin responder" (null).
 */
@Component({
  selector: 'app-segmented-control',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => SegmentedControl), multi: true },
  ],
  template: `
    <div role="group" [attr.aria-label]="ariaLabel()" class="inline-flex gap-1.5">
      @for (option of options(); track option.value) {
        <button
          type="button"
          class="min-h-11 min-w-12 rounded-lg border px-3 text-base font-semibold transition-colors duration-150 disabled:opacity-60"
          [class.border-brand-700]="value() === option.value"
          [class.bg-brand-700]="value() === option.value"
          [class.text-white]="value() === option.value"
          [class.border-stone-300]="value() !== option.value"
          [class.bg-white]="value() !== option.value"
          [class.text-stone-700]="value() !== option.value"
          [attr.aria-pressed]="value() === option.value"
          [disabled]="disabled()"
          (click)="select(option.value)"
        >
          {{ option.label }}
        </button>
      }
    </div>
  `,
})
export class SegmentedControl implements ControlValueAccessor {
  readonly options = input.required<readonly SegmentOption[]>();
  /** Nombre del grupo para el lector de pantalla (por ejemplo, "Diabetes"). */
  readonly ariaLabel = input.required<string>();

  protected readonly value = signal<SegmentValue | null>(null);
  protected readonly disabled = signal(false);
  private onChange: (value: SegmentValue | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  protected select(option: SegmentValue): void {
    const next = this.value() === option ? null : option;
    this.value.set(next);
    this.onChange(next);
    this.onTouched();
  }

  writeValue(value: SegmentValue | null): void {
    this.value.set(value ?? null);
  }

  registerOnChange(fn: (value: SegmentValue | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(disabled: boolean): void {
    this.disabled.set(disabled);
  }
}
