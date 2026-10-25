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
import { bandDrawing, cubreDiente, type Drawing, toothDrawings } from './drawings';
import { Figures } from './figures';
import { bandYDe, boxDe, facePaths, TOOTH } from './geometry';
import { colorDe, SIMBOLOS_DE_CARA } from './marks';
import type { Marca, NuevaMarca } from './models';
import { PALETA_AZUL, PALETA_OTRA, PALETA_ROJO, type OpcionPaleta } from './palette';
import { COLOR_HEX, SymbolIcon } from './symbol-icon';
import { CARAS, filaDe, inicialCara, type Cara } from './teeth';
import { ODONTOGRAM_TEXTS } from './texts';

/** Margen del diente grande: deja ver la corona, que se dibuja 3 unidades por fuera del diente. */
const PREVIEW_PAD = 5;
/** Media franja de prótesis, con su trazo. */
const BAND_HALF = 8;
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
  imports: [Figures, SymbolIcon, DatePipe, NgTemplateOutlet],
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
  /** Marcas hechas en esta sesión: en el diente grande se dibujan con el trazo, como en el odontograma. */
  readonly recientes = input<ReadonlySet<string>>(new Set());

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
  protected readonly caras = signal<Cara[]>([]);

  private readonly heading = viewChild.required<ElementRef<HTMLElement>>('heading');
  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');

  private readonly temporal = computed(() => filaDe(this.diente())?.temporal ?? false);

  /** Marcas que se ven en el diente: las suyas y las prótesis que lo abarcan. */
  protected readonly enElDiente = computed(() =>
    this.marcas().filter((m) => m.diente === this.diente() || cubreDiente(m, this.diente())),
  );

  /**
   * Diente grande con todo lo que tiene, igual que en el odontograma: caras pintadas, símbolos de
   * diente completo y el tramo de prótesis que lo cruza. En la hoja tapa el odontograma, así que
   * cada marca tiene que verse aquí. Va en unidades del diente (0 a TOOTH) y la caja recorta la
   * franja de prótesis al ancho del diente.
   */
  protected readonly preview = computed(() => {
    const diente = this.diente();
    const recientes = this.recientes();
    const marcas = this.enElDiente();
    const colores = new Map(
      marcas
        .filter((m) => m.diente === diente && SIMBOLOS_DE_CARA.includes(m.simbolo))
        .map((m) => [m.cara, COLOR_HEX[colorDe(m.simbolo, m.estado)]]),
    );
    const elegidas = this.caras();
    const box = boxDe(diente);
    const bands: Drawing[] = box ? marcas.flatMap((m) => bandDrawing(m, recientes) ?? []) : [];
    // La franja va del lado de la oclusión: debajo en los superiores, encima en los inferiores
    const bandY = box ? bandYDe(box.fila.fila) - box.y : 0;
    const top = bands.length ? Math.min(-PREVIEW_PAD, bandY - BAND_HALF) : -PREVIEW_PAD;
    const bottom = bands.length
      ? Math.max(TOOTH + PREVIEW_PAD, bandY + BAND_HALF)
      : TOOTH + PREVIEW_PAD;
    return {
      viewBox: `${-PREVIEW_PAD} ${top} ${TOOTH + 2 * PREVIEW_PAD} ${bottom - top}`,
      faces: facePaths(diente, this.temporal(), 0, 0, TOOTH).map((f) => ({
        ...f,
        fill: colores.get(f.cara) ?? '#ffffff',
        selected: elegidas.includes(f.cara),
      })),
      drawings: toothDrawings(marcas, diente, 0, 0, recientes),
      bands,
      // Las prótesis vienen en coordenadas del odontograma: se mueven para que el diente quede en 0, 0
      bandOffset: box ? `translate(${-box.x} ${-box.y})` : null,
    };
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
