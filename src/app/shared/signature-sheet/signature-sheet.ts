import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import SignaturePad from 'signature_pad';
import { DialogFocus } from '../dialog/dialog-focus';
import { SIGNATURE_TEXTS } from './texts';

/** Trazo de bolígrafo oscuro, más fino al ir rápido como una firma en papel. */
const PEN = { penColor: '#1c1917', minWidth: 1.2, maxWidth: 3.2 };

/**
 * Hoja a pantalla completa para pasarle el iPad al paciente (D-013): lo que firma, el recuadro para
 * firmar con el dedo, "Borrar" y "Firmar". Entrega la firma como PNG; quien la abre la guarda.
 */
@Component({
  selector: 'app-signature-sheet',
  imports: [DialogFocus],
  host: { '(window:resize)': 'fitCanvas()' },
  template: `
    <section
      appDialogFocus
      (dialogEscape)="cancel()"
      role="dialog"
      aria-modal="true"
      aria-labelledby="firma-titulo"
      data-testid="hoja-firma"
      class="animate-subir fixed inset-0 z-50 flex flex-col overflow-y-auto bg-white px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] md:px-8"
    >
      <header class="flex items-center justify-between gap-3">
        <h2
          data-dialog-title
          id="firma-titulo"
          tabindex="-1"
          class="text-2xl font-semibold tracking-tight text-stone-900 outline-none"
        >
          {{ texts.title }}
        </h2>
        <button type="button" class="btn-secondary" [disabled]="busy()" (click)="cancel()">
          {{ texts.cancel }}
        </button>
      </header>

      <div class="mx-auto mt-4 flex w-full max-w-3xl flex-1 flex-col gap-4">
        <p class="text-lg font-semibold text-stone-900">{{ paciente() }}</p>
        <p class="text-lg leading-relaxed text-stone-800">{{ declaracion() }}</p>

        <div>
          <p class="text-sm text-stone-600" id="firma-ayuda">{{ texts.hint }}</p>
          <!-- La línea de firma va dibujada en el fondo, no en el PNG -->
          <div
            class="relative mt-2 h-56 overflow-hidden rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 md:h-72"
          >
            <div
              class="pointer-events-none absolute inset-x-8 bottom-12 border-b border-stone-400"
              aria-hidden="true"
            ></div>
            <canvas
              #canvas
              class="absolute inset-0 size-full touch-none"
              role="img"
              [attr.aria-label]="texts.canvasLabel"
              aria-describedby="firma-ayuda"
              data-testid="recuadro-firma"
            ></canvas>
          </div>
        </div>

        @if (error(); as message) {
          <p role="alert" class="text-sm font-medium text-red-700">{{ message }}</p>
        }

        <div class="mt-auto flex flex-wrap justify-end gap-3 pt-2">
          <button
            type="button"
            class="btn-secondary min-h-12"
            [disabled]="empty() || busy()"
            (click)="clear()"
          >
            {{ texts.clear }}
          </button>
          <button
            type="button"
            class="btn-primary"
            [disabled]="empty() || busy()"
            (click)="confirm()"
          >
            {{ busy() ? texts.saving : texts.confirm }}
          </button>
        </div>
      </div>
    </section>
  `,
})
export class SignatureSheet {
  readonly paciente = input.required<string>();
  /** El texto que el paciente firma, completo y a la vista. */
  readonly declaracion = input.required<string>();
  readonly busy = input(false);
  readonly error = input<string | null>(null);

  readonly signed = output<Blob>();
  /** El trazo cambió (nuevo trazo o "Borrar"): una firma subida antes ya no es esta. */
  readonly changed = output();
  readonly cancelled = output();

  protected readonly texts = SIGNATURE_TEXTS;
  protected readonly empty = signal(true);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private pad: SignaturePad | null = null;

  constructor() {
    afterNextRender(() => {
      this.pad = new SignaturePad(this.canvas().nativeElement, PEN);
      this.pad.addEventListener('endStroke', () => {
        this.empty.set(this.pad?.isEmpty() ?? true);
        this.changed.emit();
      });
      this.fitCanvas();
    });
    inject(DestroyRef).onDestroy(() => this.pad?.off());
  }

  /** Ajusta el lienzo a su tamaño y a la densidad de la pantalla sin perder lo ya firmado. */
  protected fitCanvas(): void {
    const pad = this.pad;
    if (!pad) return;
    const canvas = this.canvas().nativeElement;
    const ratio = Math.max(window.devicePixelRatio || 1, 1);
    const trazos = pad.toData();
    canvas.width = canvas.offsetWidth * ratio;
    canvas.height = canvas.offsetHeight * ratio;
    canvas.getContext('2d')?.scale(ratio, ratio);
    pad.fromData(trazos);
  }

  protected clear(): void {
    this.pad?.clear();
    this.empty.set(true);
    this.changed.emit();
  }

  protected cancel(): void {
    if (!this.busy()) this.cancelled.emit();
  }

  protected confirm(): void {
    if (!this.pad || this.pad.isEmpty() || this.busy()) return;
    this.canvas().nativeElement.toBlob((png) => {
      if (png) this.signed.emit(png);
    }, 'image/png');
  }
}
