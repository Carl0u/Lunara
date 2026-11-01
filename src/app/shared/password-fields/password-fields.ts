import { Component, computed, input, model, signal } from '@angular/core';
import { checkPassword, PASSWORD_RULES } from '../../core/auth/password-rules';
import { PASSWORD_FIELDS_TEXTS } from './texts';

/**
 * Contraseña nueva y su repetición, con las reglas de D-047 a la vista mientras se escribe. Quien la
 * usa decide cuándo enviar (`meetsPasswordRules` y que las dos coincidan).
 */
@Component({
  selector: 'app-password-fields',
  template: `
    <div class="flex flex-col gap-4">
      <div>
        <div class="flex items-center justify-between gap-3">
          <label [for]="idPrefix() + '-nueva'" class="field-label">{{ texts.newLabel }}</label>
          <button
            type="button"
            class="-my-2 inline-flex min-h-11 items-center rounded-lg px-2 text-sm font-semibold text-brand-700 active:bg-brand-50"
            [attr.aria-pressed]="visible()"
            [attr.aria-label]="texts.showLabel"
            (click)="visible.set(!visible())"
          >
            {{ visible() ? texts.hide : texts.show }}
          </button>
        </div>
        <input
          [id]="idPrefix() + '-nueva'"
          [type]="visible() ? 'text' : 'password'"
          class="field-input"
          autocomplete="new-password"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          [attr.aria-describedby]="idPrefix() + '-reglas'"
          [value]="password()"
          (input)="password.set(valueOf($event))"
        />
      </div>

      <div [id]="idPrefix() + '-reglas'">
        <p class="text-sm text-stone-600">{{ texts.rulesTitle }}</p>
        <ul class="mt-1 flex flex-col gap-1 text-sm">
          @for (regla of reglas(); track regla.clave) {
            <li
              class="flex items-start gap-2"
              [class.text-emerald-800]="regla.cumplida"
              [class.text-stone-600]="!regla.cumplida"
            >
              <svg viewBox="0 0 16 16" class="mt-0.5 size-4 shrink-0" aria-hidden="true">
                @if (regla.cumplida) {
                  <path
                    d="M3.5 8.5 6.5 11.5 12.5 4.5"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                } @else {
                  <circle cx="8" cy="8" r="2.5" fill="currentColor" />
                }
              </svg>
              <span>
                {{ regla.texto }}
                <span class="sr-only">({{ regla.cumplida ? texts.met : texts.pending }})</span>
              </span>
            </li>
          }
        </ul>
      </div>

      <div>
        <label [for]="idPrefix() + '-repetida'" class="field-label">{{ texts.confirmLabel }}</label>
        <input
          [id]="idPrefix() + '-repetida'"
          [type]="visible() ? 'text' : 'password'"
          class="field-input"
          autocomplete="new-password"
          autocapitalize="none"
          autocorrect="off"
          spellcheck="false"
          [attr.aria-invalid]="mismatch()"
          [attr.aria-describedby]="mismatch() ? idPrefix() + '-no-coincide' : null"
          [class.border-red-600]="mismatch()"
          [value]="confirmation()"
          (input)="confirmation.set(valueOf($event))"
        />
        @if (mismatch()) {
          <p [id]="idPrefix() + '-no-coincide'" class="mt-1 text-sm font-medium text-red-700">
            {{ texts.mismatch }}
          </p>
        }
      </div>
    </div>
  `,
})
export class PasswordFields {
  readonly password = model('');
  readonly confirmation = model('');
  /** Prefijo de los id, para que dos formularios en una misma página no choquen. */
  readonly idPrefix = input.required<string>();
  /** Muestra "no coinciden" solo después de intentar enviar. */
  readonly showErrors = input(false);

  protected readonly texts = PASSWORD_FIELDS_TEXTS;
  protected readonly visible = signal(false);
  protected readonly reglas = computed(() => {
    const cumplidas = checkPassword(this.password());
    return PASSWORD_RULES.map((clave) => ({
      clave,
      texto: PASSWORD_FIELDS_TEXTS.rules[clave],
      cumplida: cumplidas[clave],
    }));
  });
  protected readonly mismatch = computed(
    () => this.showErrors() && this.confirmation() !== this.password(),
  );

  protected valueOf(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
