import { CARAS, FILAS, type Cara, type Fila, type FilaOdontograma, type Posicion, posicionCara } from './teeth';

/** Medidas del dibujo en unidades SVG. Con el ancho del iPad, cada diente mide más de 44 px. */
export const TOOTH = 40;
const GAP = 6;
const MIDLINE = 20;
export const LABEL_WIDTH = 96;
const STEP = TOOTH + GAP;
/** Alto de la franja de prótesis, del lado de la oclusión de cada fila. */
export const BAND = 14;

const MID_X = LABEL_WIDTH + 8 * STEP - GAP + MIDLINE / 2;
export const CHART_WIDTH = MID_X + MIDLINE / 2 + 8 * STEP - GAP + 8;
export const CHART_HEIGHT = 348;

interface FilaLayout {
  /** Borde superior de los dientes */
  readonly top: number;
  /** Línea base de los números */
  readonly numberY: number;
  /** Centro vertical de la franja de prótesis */
  readonly bandY: number;
}

/** Números afuera (arriba en los superiores, abajo en los inferiores), como en el Word. */
const LAYOUT: Record<Fila, FilaLayout> = {
  permanente_superior: { top: 20, numberY: 14, bandY: 20 + TOOTH + BAND / 2 + 1 },
  temporal_superior: { top: 104, numberY: 98, bandY: 104 + TOOTH + BAND / 2 + 1 },
  temporal_inferior: { top: 196, numberY: 252, bandY: 196 - BAND / 2 - 1 },
  permanente_inferior: { top: 284, numberY: 340, bandY: 284 - BAND / 2 - 1 },
};

/** Dónde van los rótulos VESTIBULAR y LINGUAL de la imagen del Word. */
export const LABELS = {
  vestibularSuperior: { x: 8, y: 20 + TOOTH / 2 + 4 },
  lingual: { x: 8, y: 178 },
  vestibularInferior: { x: 8, y: 284 + TOOTH / 2 + 4 },
};
export const MIDLINE_X = MID_X;

export interface ToothBox {
  readonly diente: number;
  readonly fila: FilaOdontograma;
  readonly x: number;
  readonly y: number;
  readonly numberY: number;
}

function xDe(fila: FilaOdontograma, lado: 'izquierda' | 'derecha', i: number): number {
  if (lado === 'derecha') return MID_X + MIDLINE / 2 + i * STEP;
  // Los temporales se alinean hacia la línea media: el 51 debajo del 11 y el 55 debajo del 15
  const offset = fila.temporal ? 3 : 0;
  return LABEL_WIDTH + (offset + i) * STEP;
}

/** Posición de cada uno de los 52 dientes. */
export const TOOTH_BOXES: readonly ToothBox[] = FILAS.flatMap((fila) => {
  const { top, numberY } = LAYOUT[fila.fila];
  return [
    ...fila.izquierda.map((diente, i) => ({ diente, fila, x: xDe(fila, 'izquierda', i), y: top, numberY })),
    ...fila.derecha.map((diente, i) => ({ diente, fila, x: xDe(fila, 'derecha', i), y: top, numberY })),
  ];
});

export function boxDe(diente: number): ToothBox | undefined {
  return TOOTH_BOXES.find((b) => b.diente === diente);
}

export function bandYDe(fila: Fila): number {
  return LAYOUT[fila].bandY;
}

export function filaExtremos(fila: FilaOdontograma): { x1: number; x2: number } {
  const boxes = TOOTH_BOXES.filter((b) => b.fila.fila === fila.fila);
  return { x1: Math.min(...boxes.map((b) => b.x)), x2: Math.max(...boxes.map((b) => b.x)) + TOOTH };
}

const r = (n: number) => Math.round(n * 100) / 100;

/** Cuadro de 5 caras (permanentes): cuatro trapecios y un cuadro central. */
function squareFace(posicion: Posicion, x: number, y: number, s: number): string {
  const k = s * 0.28;
  const pts: Record<Posicion, [number, number][]> = {
    arriba: [[x, y], [x + s, y], [x + s - k, y + k], [x + k, y + k]],
    abajo: [[x, y + s], [x + s, y + s], [x + s - k, y + s - k], [x + k, y + s - k]],
    izquierda: [[x, y], [x + k, y + k], [x + k, y + s - k], [x, y + s]],
    derecha: [[x + s, y], [x + s - k, y + k], [x + s - k, y + s - k], [x + s, y + s]],
    centro: [[x + k, y + k], [x + s - k, y + k], [x + s - k, y + s - k], [x + k, y + s - k]],
  };
  return `M${pts[posicion].map(([px, py]) => `${r(px)},${r(py)}`).join('L')}Z`;
}

/** Círculo de 5 caras (temporales): cuatro sectores de anillo y un círculo central. */
function circleFace(posicion: Posicion, x: number, y: number, s: number): string {
  const cx = x + s / 2;
  const cy = y + s / 2;
  const R = s / 2;
  const ri = R * 0.42;
  if (posicion === 'centro') {
    return `M${r(cx - ri)},${r(cy)}A${r(ri)},${r(ri)} 0 1 0 ${r(cx + ri)},${r(cy)}A${r(ri)},${r(ri)} 0 1 0 ${r(cx - ri)},${r(cy)}Z`;
  }
  // Ángulos en grados, medidos como en SVG (0 = derecha, 90 = abajo)
  const rangos: Record<Exclude<Posicion, 'centro'>, [number, number]> = {
    arriba: [225, 315],
    derecha: [315, 405],
    abajo: [45, 135],
    izquierda: [135, 225],
  };
  const [a1, a2] = rangos[posicion].map((a) => (a * Math.PI) / 180);
  const p = (radio: number, a: number) => `${r(cx + radio * Math.cos(a))},${r(cy + radio * Math.sin(a))}`;
  return `M${p(R, a1)}A${r(R)},${r(R)} 0 0 1 ${p(R, a2)}L${p(ri, a2)}A${r(ri)},${r(ri)} 0 0 0 ${p(ri, a1)}Z`;
}

export interface FacePath {
  readonly cara: Cara;
  readonly path: string;
}

/** Caminos SVG de las 5 caras de un diente, cada una en su lugar según el cuadrante. */
export function facePaths(diente: number, temporal: boolean, x: number, y: number, s: number): FacePath[] {
  return CARAS.map((cara) => {
    const posicion = posicionCara(diente, cara);
    return { cara, path: temporal ? circleFace(posicion, x, y, s) : squareFace(posicion, x, y, s) };
  });
}
