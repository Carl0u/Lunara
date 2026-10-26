import {
  afterNextRender,
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  output,
} from '@angular/core';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Comportamiento común de las ventanas que se abren sobre la pantalla (hoja del diente, hoja de
 * firma): al abrirse, el foco va al título (`data-dialog-title`) para el lector de pantalla; Escape
 * avisa para cerrar; y, si es modal, Tab y Mayús+Tab no salen de la ventana.
 */
@Directive({
  selector: '[appDialogFocus]',
  host: {
    '(keydown)': 'trapFocus($event)',
    '(document:keydown.escape)': 'dialogEscape.emit()',
  },
})
export class DialogFocus {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Modal (por defecto): el foco no sale. El panel acoplado del diente no es modal. */
  readonly modal = input(true, { alias: 'appDialogFocus', transform: booleanAttribute });
  readonly dialogEscape = output();

  constructor() {
    afterNextRender(() => this.focusTitle());
  }

  /** Lleva el foco al título sin mover la pantalla (por ejemplo, al cambiar de diente). */
  focusTitle(): void {
    this.host.nativeElement
      .querySelector<HTMLElement>('[data-dialog-title]')
      ?.focus({ preventScroll: true });
  }

  protected trapFocus(event: KeyboardEvent): void {
    if (!this.modal() || event.key !== 'Tab') return;
    const focusable = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE));
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    const title = this.host.nativeElement.querySelector('[data-dialog-title]');
    if (event.shiftKey && (active === first || active === title)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
