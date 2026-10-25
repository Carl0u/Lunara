import { Component, computed, DestroyRef, effect, inject, input, signal, untracked } from '@angular/core';
import { describeCaras, describeMarca } from './describe';
import { marcasVigentes } from './marks';
import type { Marca, NuevaMarca, RegistroOdontograma } from './models';
import { OdontogramChart } from './odontogram-chart';
import { OdontogramService } from './odontogram-service';
import type { OpcionPaleta } from './palette';
import { filaDe } from './teeth';
import { ODONTOGRAM_TEXTS } from './texts';
import { ToothPanel } from './tooth-panel';

/** Cuánto se ve el aviso con "Deshacer". */
const TOAST_MS = 8000;

interface Toast {
  readonly message: string;
  readonly undo: (() => Promise<void>) | null;
}

/** Odontograma de un paciente: carga, marca, anula y deshace (RF-34 a RF-37). */
@Component({
  selector: 'app-odontogram',
  imports: [OdontogramChart, ToothPanel],
  templateUrl: './odontogram.html',
})
export class Odontogram {
  private readonly service = inject(OdontogramService);

  readonly pacienteId = input.required<string>();

  protected readonly texts = ODONTOGRAM_TEXTS;
  protected readonly state = signal<'loading' | 'error' | 'ready'>('loading');
  private readonly registros = signal<RegistroOdontograma[]>([]);
  protected readonly marcas = computed(() => marcasVigentes(this.registros()));

  protected readonly selectedTooth = signal<number | null>(null);
  /** Prótesis fija o removible: se eligió el pilar inicial y falta tocar el final. */
  protected readonly range = signal<{ opcion: OpcionPaleta; desde: number } | null>(null);
  protected readonly rangeError = signal(false);
  protected readonly busy = signal(false);
  protected readonly toast = signal<Toast | null>(null);
  protected readonly highlighted = computed(() => this.range()?.desde ?? this.selectedTooth());
  protected readonly rangePrompt = computed(() => {
    const r = this.range();
    return r ? ODONTOGRAM_TEXTS.range.prompt(ODONTOGRAM_TEXTS.symbols[r.opcion.simbolo], r.desde) : null;
  });

  private toastTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.toastTimer));
    effect(() => {
      const id = this.pacienteId();
      untracked(() => void this.load(id));
    });
  }

  protected async load(id = this.pacienteId()): Promise<void> {
    this.state.set('loading');
    try {
      this.registros.set(await this.service.list(id));
      this.state.set('ready');
    } catch {
      this.state.set('error');
    }
  }

  protected onToothTap(diente: number): void {
    const r = this.range();
    if (!r) {
      this.selectedTooth.set(diente);
      return;
    }
    if (diente === r.desde || filaDe(diente)?.fila !== filaDe(r.desde)?.fila) {
      this.rangeError.set(true);
      return;
    }
    this.range.set(null);
    this.rangeError.set(false);
    void this.mark([{ diente: r.desde, dienteHasta: diente, simbolo: r.opcion.simbolo, estado: r.opcion.estado }]);
  }

  protected onRangeStarted(opcion: OpcionPaleta): void {
    const desde = this.selectedTooth();
    if (desde === null) return;
    this.selectedTooth.set(null);
    this.rangeError.set(false);
    this.range.set({ opcion, desde });
  }

  protected cancelRange(): void {
    this.range.set(null);
    this.rangeError.set(false);
  }

  protected async mark(nuevas: NuevaMarca[]): Promise<void> {
    if (this.busy() || nuevas.length === 0) return;
    await this.run(async () => {
      const creadas = await this.service.mark(this.pacienteId(), nuevas);
      this.add(creadas);
      const primera = creadas[0] as Marca;
      const caras = creadas.map((c) => c.cara).filter((c) => c !== null);
      const descripcion = primera.cara ? describeCaras(primera, caras) : `${describeMarca(primera)} · ${primera.diente}`;
      this.showToast(ODONTOGRAM_TEXTS.toast.marked(descripcion), async () => {
        this.add(await this.service.annul(this.pacienteId(), creadas as Marca[]));
      });
    });
  }

  /** Anular: sale del odontograma y queda en el historial. "Deshacer" la vuelve a marcar igual. */
  protected async annul(marca: Marca): Promise<void> {
    if (this.busy()) return;
    await this.run(async () => {
      this.add(await this.service.annul(this.pacienteId(), [marca]));
      this.showToast(ODONTOGRAM_TEXTS.toast.annulled(describeMarca(marca)), async () => {
        const { diente, simbolo } = marca;
        this.add(
          await this.service.mark(this.pacienteId(), [
            {
              diente,
              simbolo,
              cara: marca.cara ?? undefined,
              estado: marca.estado ?? undefined,
              dienteHasta: marca.dienteHasta ?? undefined,
            },
          ]),
        );
      });
    });
  }

  protected async undo(): Promise<void> {
    const action = this.toast()?.undo;
    this.hideToast();
    if (action) await this.run(action);
  }

  protected hideToast(): void {
    clearTimeout(this.toastTimer);
    this.toast.set(null);
  }

  private add(nuevos: RegistroOdontograma[]): void {
    this.registros.update((actuales) => [...actuales, ...nuevos]);
  }

  private showToast(message: string, undo: (() => Promise<void>) | null): void {
    clearTimeout(this.toastTimer);
    this.toast.set({ message, undo });
    this.toastTimer = setTimeout(() => this.toast.set(null), TOAST_MS);
  }

  /** Una acción a la vez: evita el doble toque y avisa si falla la conexión. */
  private async run(action: () => Promise<void>): Promise<void> {
    this.busy.set(true);
    try {
      await action();
    } catch {
      this.showToast(ODONTOGRAM_TEXTS.toast.error, null);
    } finally {
      this.busy.set(false);
    }
  }
}
