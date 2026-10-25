import { DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { describeMarca, nombreOpcion } from './describe';
import { facePaths } from './geometry';
import { colorDe, SIMBOLOS_DE_CARA } from './marks';
import type { Marca, NuevaMarca } from './models';
import { PALETA_AZUL, PALETA_OTRA, PALETA_ROJO, type OpcionPaleta } from './palette';
import { COLOR_HEX, SymbolIcon } from './symbol-icon';
import { CARAS, dientesEntre, filaDe, inicialCara, type Cara } from './teeth';
import { ODONTOGRAM_TEXTS } from './texts';

const BIG = 160;
const BIG_PAD = 10;
const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface OpcionVista extends OpcionPaleta {
  /** Nombre visible, como en la leyenda del Word. */
  readonly nombre: string;
  /** "Endodoncia, por hacer": rojo y azul no se distinguen solo por el color (WCAG 1.4.1). */
  readonly ariaLabel: string;
}

function vista(opcion: OpcionPaleta): OpcionVista {
  return {
    ...opcion,
    nombre: ODONTOGRAM_TEXTS.symbols[opcion.simbolo],
    ariaLabel: nombreOpcion(opcion),
  };
}

/**
 * Panel de un diente (RF-37, D-058, D-059). Acoplado bajo el odontograma en iPad horizontal y PC
 * (sin velo: tocar otro diente lo cambia) o como hoja modal en celular e iPad vertical.
 * Caras para tocar en grande o con botones V·M·O·D·L, la paleta de la leyenda en sus dos colores y
 * las marcas del diente con "Anular".
 */
@Component({
  selector: 'app-tooth-panel',
  imports: [SymbolIcon, DatePipe, NgTemplateOutlet],
  templateUrl: './tooth-panel.html',
  host: { '(document:keydown.escape)': 'closed.emit()' },
  // La cara del diente grande se tiñe como tinta, igual que en el odontograma
  styles: `
    path[data-cara] {
      transition:
        fill 320ms var(--ease-llegada),
        stroke-width 120ms ease-out;
    }
    @media (prefers-reduced-motion: reduce) {
      path[data-cara] {
        transition: none;
      }
    }
  `,
})
export class ToothPanel {
  private readonly injector = inject(Injector);

  readonly diente = input.required<number>();
  readonly marcas = input.required<readonly Marca[]>();
  readonly busy = input(false);
  /** Acoplado bajo el odontograma (pantallas de 1024 px o más) o como hoja modal. */
  readonly docked = input(false);

  readonly marked = output<NuevaMarca[]>();
  readonly annulled = output<Marca>();
  readonly rangeStarted = output<OpcionPaleta>();
  readonly closed = output();

  protected readonly texts = ODONTOGRAM_TEXTS;
  protected readonly rojo = PALETA_ROJO.map(vista);
  protected readonly azul = PALETA_AZUL.map(vista);
  protected readonly otra = PALETA_OTRA.map(vista);
  /** Rojo y azul intercalados para la grilla de dos columnas de la hoja (rojo a la izquierda). */
  protected readonly paleta = this.rojo.flatMap((rojo, i) => [rojo, this.azul[i]]);
  protected readonly viewBox = `0 0 ${BIG + 2 * BIG_PAD} ${BIG + 2 * BIG_PAD}`;
  protected readonly caras = signal<Cara[]>([]);

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');

  private readonly temporal = computed(() => filaDe(this.diente())?.temporal ?? false);

  /** Marcas que se ven en el diente: las suyas y las prótesis que lo abarcan. */
  protected readonly enElDiente = computed(() =>
    this.marcas().filter(
      (m) =>
        m.diente === this.diente() ||
        (m.dienteHasta !== null && dientesEntre(m.diente, m.dienteHasta).includes(this.diente())),
    ),
  );

  protected readonly faces = computed(() => {
    const colores = new Map(
      this.enElDiente()
        .filter((m) => m.diente === this.diente() && SIMBOLOS_DE_CARA.includes(m.simbolo))
        .map((m) => [m.cara, COLOR_HEX[colorDe(m.simbolo, m.estado)]]),
    );
    const elegidas = this.caras();
    return facePaths(this.diente(), this.temporal(), BIG_PAD, BIG_PAD, BIG).map((f) => ({
      ...f,
      fill: colores.get(f.cara) ?? '#ffffff',
      selected: elegidas.includes(f.cara),
    }));
  });

  protected readonly faceButtons = computed(() =>
    CARAS.map((cara) => ({
      cara,
      inicial: inicialCara(this.diente(), cara),
      nombre: ODONTOGRAM_TEXTS.faces[cara],
      selected: this.caras().includes(cara),
    })),
  );

  protected readonly carasTexto = computed(() => {
    const elegidas = this.caras();
    return elegidas.length
      ? CARAS.filter((c) => elegidas.includes(c))
          .map((c) => inicialCara(this.diente(), c))
          .join(' · ')
      : ODONTOGRAM_TEXTS.panel.noFaces;
  });

  protected readonly lista = computed(() =>
    this.enElDiente()
      .map((m) => ({ marca: m, texto: describeMarca(m), color: colorDe(m.simbolo, m.estado) }))
      .reverse(),
  );

  constructor() {
    // Al cambiar de diente: sin caras elegidas y el foco en el título del panel (lector de pantalla)
    effect(() => {
      this.diente();
      untracked(() => {
        this.caras.set([]);
        afterNextRender(() => this.heading().nativeElement.focus({ preventScroll: true }), {
          injector: this.injector,
        });
      });
    });
  }

  /** En la hoja modal, Tab y Mayús+Tab no salen del panel. */
  protected trapFocus(event: KeyboardEvent): void {
    if (this.docked() || event.key !== 'Tab') return;
    const focusable = Array.from(
      this.panel().nativeElement.querySelectorAll<HTMLElement>(FOCUSABLE),
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === this.heading().nativeElement)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  protected toggleCara(cara: Cara): void {
    this.caras.update((caras) =>
      caras.includes(cara) ? caras.filter((c) => c !== cara) : [...caras, cara],
    );
  }

  protected needsFaces(opcion: OpcionPaleta): boolean {
    return opcion.aplicacion === 'cara' && this.caras().length === 0;
  }

  protected choose(opcion: OpcionPaleta): void {
    if (this.busy() || this.needsFaces(opcion)) return;
    const diente = this.diente();
    switch (opcion.aplicacion) {
      case 'cara':
        this.marked.emit(this.caras().map((cara) => ({ diente, cara, simbolo: opcion.simbolo })));
        this.caras.set([]);
        return;
      case 'tramo':
        this.rangeStarted.emit(opcion);
        return;
      default:
        this.marked.emit([{ diente, simbolo: opcion.simbolo, estado: opcion.estado }]);
        this.caras.set([]);
    }
  }
}
