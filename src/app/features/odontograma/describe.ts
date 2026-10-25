import type { Marca } from './models';
import { inicialCara, type Cara } from './teeth';
import { ODONTOGRAM_TEXTS } from './texts';

const t = ODONTOGRAM_TEXTS;

/** "Endodoncia (realizada)", "Corona (por hacer)": solo cuando el símbolo tiene los dos colores. */
function nombreConEstado(marca: Pick<Marca, 'simbolo' | 'estado'>): string {
  const nombre = t.symbols[marca.simbolo];
  if (!marca.estado) return nombre;
  return `${nombre} (${marca.estado === 'realizado' ? 'realizado' : 'por hacer'})`;
}

/** "14–16": el tramo de una prótesis, del número menor al mayor. */
function tramo(desde: number, hasta: number): string {
  const [a, b] = [desde, hasta].sort((x, y) => x - y);
  return `${a}–${b}`;
}

/** Descripción corta de una marca para la lista del diente: "Caries en O", "Prótesis fija 14–16". */
export function describeMarca(marca: Marca): string {
  const nombre = nombreConEstado(marca);
  if (marca.cara) return `${nombre} en ${inicialCara(marca.diente, marca.cara)}`;
  if (marca.dienteHasta) return `${nombre} ${tramo(marca.diente, marca.dienteHasta)}`;
  return nombre;
}

/** Para los avisos, siempre con el diente: "Caries en 16 (O)", "Corona (por hacer) en 46", "Prótesis fija (por hacer) 14–16". */
export function describeConDiente(marca: Marca): string {
  if (marca.cara) return describeCaras(marca, [marca.cara]);
  if (marca.dienteHasta) return describeMarca(marca);
  return `${nombreConEstado(marca)} en ${marca.diente}`;
}

/** Nombre accesible de una opción de la paleta: "Endodoncia, por hacer" (el color no basta para distinguirlas). */
export function nombreOpcion(opcion: { simbolo: Marca['simbolo']; estado?: Marca['estado'] }): string {
  const nombre = t.symbols[opcion.simbolo];
  if (!opcion.estado) return nombre;
  return `${nombre}, ${opcion.estado === 'realizado' ? 'realizado' : 'por hacer'}`;
}

/** "Caries en 16 (M·O·D)" para el aviso después de marcar varias caras juntas. */
export function describeCaras(marca: Pick<Marca, 'simbolo' | 'estado' | 'diente'>, caras: readonly Cara[]): string {
  const nombre = nombreConEstado(marca);
  if (caras.length === 0) return `${nombre} en ${marca.diente}`;
  return `${nombre} en ${marca.diente} (${caras.map((c) => inicialCara(marca.diente, c)).join('·')})`;
}
