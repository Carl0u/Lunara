import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { injectMediaQuery, prefersReducedMotion } from '../../shared/media-query';
import { describeCaras, describeConDiente } from './describe';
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
/** Desde este ancho el panel se acopla bajo el odontograma (iPad horizontal y PC, D-059). */
const DOCKED_QUERY = '(min-width: 1024px)';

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
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly pacienteId = input.required<string>();

  protected readonly texts = ODONTOGRAM_TEXTS;
  protected readonly docked = injectMediaQuery(DOCKED_QUERY);
  protected readonly state = signal<'loading' | 'error' | 'ready'>('loading');
  private readonly registros = signal<RegistroOdontograma[]>([]);
  protected readonly marcas = computed(() => marcasVigentes(this.registros()));
  /** Marcas hechas en esta sesión: el odontograma las dibuja con el trazo del bolígrafo. */
  protected readonly recientes = signal<ReadonlySet<string>>(new Set());

  protected readonly selectedTooth = signal<number | null>(null);
  /** Prótesis fija o removible: se eligió el pilar inicial y falta tocar el final. */
  protected readonly range = signal<{ opcion: OpcionPaleta; desde: number } | null>(null);
  protected readonly rangeError = signal(false);
  protected readonly busy = signal(false);
  protected readonly toast = signal<Toast | null>(null);
  protected readonly highlighted = computed(() => this.range()?.desde ?? this.selectedTooth());
  protected readonly rangePrompt = computed(() => {
    const r = this.range();
    return r
      ? ODONTOGRAM_TEXTS.range.prompt(ODONTOGRAM_TEXTS.symbols[r.opcion.simbolo], r.desde)
      : null;
  });
  /** Con el panel acoplado abierto, su paleta ya muestra los símbolos: la leyenda se oculta para ganar alto. */
  protected readonly showLegend = computed(() => !(this.docked() && this.selectedTooth() !== null));

  private readonly chartArea = viewChild<ElementRef<HTMLElement>>('chartArea');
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
      const opening = this.selectedTooth() === null;
      this.selectedTooth.set(diente);
      if (opening && this.docked()) this.bringChartIntoView();
      return;
    }
    if (diente === r.desde || filaDe(diente)?.fila !== filaDe(r.desde)?.fila) {
      this.rangeError.set(true);
      return;
    }
    this.range.set(null);
    this.rangeError.set(false);
    void this.mark([
      { diente: r.desde, dienteHasta: diente, simbolo: r.opcion.simbolo, estado: r.opcion.estado },
    ]);
  }

  /** Cierra el panel y devuelve el foco al diente que estaba abierto (teclado y lector de pantalla). */
  protected closePanel(): void {
    const diente = this.selectedTooth();
    this.selectedTooth.set(null);
    if (diente !== null) this.focusTooth(diente);
  }

  protected onRangeStarted(opcion: OpcionPaleta): void {
    const desde = this.selectedTooth();
    if (desde === null) return;
    this.selectedTooth.set(null);
    this.rangeError.set(false);
    this.range.set({ opcion, desde });
  }

  protected cancelRange(): void {
    const desde = this.range()?.desde;
    this.range.set(null);
    this.rangeError.set(false);
    if (desde !== undefined) this.focusTooth(desde);
  }

  protected async mark(nuevas: NuevaMarca[]): Promise<void> {
    if (this.busy() || nuevas.length === 0) return;
    await this.run(async () => {
      const creadas = (await this.service.mark(this.pacienteId(), nuevas)) as Marca[];
      this.add(creadas);
      const primera = creadas[0];
      const caras = creadas.map((c) => c.cara).filter((c) => c !== null);
      const descripcion = primera.cara ? describeCaras(primera, caras) : describeConDiente(primera);
      this.showToast(ODONTOGRAM_TEXTS.toast.marked(descripcion), async () => {
        this.add(await this.service.annul(this.pacienteId(), creadas));
      });
    });
  }

  /** Anular: sale del odontograma y queda en el historial. "Deshacer" la vuelve a marcar igual. */
  protected async annul(marca: Marca): Promise<void> {
    if (this.busy()) return;
    await this.run(async () => {
      this.add(await this.service.annul(this.pacienteId(), [marca]));
      this.showToast(ODONTOGRAM_TEXTS.toast.annulled(describeConDiente(marca)), async () => {
        this.add(
          await this.service.mark(this.pacienteId(), [
            {
              diente: marca.diente,
              simbolo: marca.simbolo,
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
    if (!action) return;
    await this.run(async () => {
      await action();
      this.showToast(ODONTOGRAM_TEXTS.toast.undone, null);
    });
  }

  protected hideToast(): void {
    clearTimeout(this.toastTimer);
    this.toast.set(null);
  }

  /** Lleva el odontograma justo bajo el encabezado para que conviva con el panel acoplado. */
  private bringChartIntoView(): void {
    afterNextRender(
      () =>
        this.chartArea()?.nativeElement.scrollIntoView({
          block: 'start',
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        }),
      { injector: this.injector },
    );
  }

  private focusTooth(diente: number): void {
    afterNextRender(
      () =>
        this.host.nativeElement
          .querySelector<SVGElement>(`[data-diente="${diente}"]`)
          ?.focus({ preventScroll: true }),
      { injector: this.injector },
    );
  }

  private add(nuevos: RegistroOdontograma[]): void {
    this.registros.update((actuales) => [...actuales, ...nuevos]);
    const marcas = nuevos.filter((r) => r.simbolo !== null).map((r) => r.id);
    if (marcas.length) this.recientes.update((ids) => new Set([...ids, ...marcas]));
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
