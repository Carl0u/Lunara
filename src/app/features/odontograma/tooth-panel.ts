import { DatePipe } from '@angular/common';
import { Component, computed, effect, input, output, signal, untracked } from '@angular/core';
import { describeMarca } from './describe';
import { facePaths } from './geometry';
import { colorDe, SIMBOLOS_DE_CARA } from './marks';
import type { Marca, NuevaMarca } from './models';
import { PALETA_AZUL, PALETA_OTRA, PALETA_ROJO, type OpcionPaleta } from './palette';
import { COLOR_HEX, SymbolIcon } from './symbol-icon';
import { CARAS, dientesEntre, filaDe, inicialCara, type Cara } from './teeth';
import { ODONTOGRAM_TEXTS } from './texts';

const BIG = 160;
const BIG_PAD = 10;

/**
 * Panel de un diente (RF-37): caras para tocar en grande o con botones V·M·O·D·L, la paleta de la
 * leyenda en sus dos colores y las marcas del diente con "Anular". Se queda abierto para seguir marcando.
 */
@Component({
  selector: 'app-tooth-panel',
  imports: [SymbolIcon, DatePipe],
  templateUrl: './tooth-panel.html',
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class ToothPanel {
  readonly diente = input.required<number>();
  readonly marcas = input.required<readonly Marca[]>();
  readonly busy = input(false);

  readonly marked = output<NuevaMarca[]>();
  readonly annulled = output<Marca>();
  readonly rangeStarted = output<OpcionPaleta>();
  readonly closed = output();

  protected readonly texts = ODONTOGRAM_TEXTS;
  /** Rojo y azul intercalados para la grilla de dos columnas (rojo a la izquierda). */
  protected readonly paleta = PALETA_ROJO.flatMap((rojo, i) => [rojo, PALETA_AZUL[i]]);
  protected readonly otra = PALETA_OTRA;
  protected readonly viewBox = `0 0 ${BIG + 2 * BIG_PAD} ${BIG + 2 * BIG_PAD}`;
  protected readonly caras = signal<Cara[]>([]);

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
      ? CARAS.filter((c) => elegidas.includes(c)).map((c) => inicialCara(this.diente(), c)).join(' · ')
      : ODONTOGRAM_TEXTS.panel.noFaces;
  });

  protected readonly lista = computed(() =>
    this.enElDiente()
      .map((m) => ({ marca: m, texto: describeMarca(m), color: colorDe(m.simbolo, m.estado) }))
      .reverse(),
  );

  constructor() {
    // Al cambiar de diente se empieza sin caras elegidas
    effect(() => {
      this.diente();
      untracked(() => this.caras.set([]));
    });
  }

  protected toggleCara(cara: Cara): void {
    this.caras.update((caras) => (caras.includes(cara) ? caras.filter((c) => c !== cara) : [...caras, cara]));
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
