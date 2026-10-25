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

/** Descripción corta de una marca para la lista del diente y el aviso: "Caries en O", "Prótesis fija 14–16". */
export function describeMarca(marca: Marca): string {
  const nombre = nombreConEstado(marca);
  if (marca.cara) return `${nombre} en ${inicialCara(marca.diente, marca.cara)}`;
  if (marca.dienteHasta) return `${nombre} ${marca.diente}–${marca.dienteHasta}`;
  return nombre;
}

/** "Caries en 16 (M·O·D)" para el aviso después de marcar varias caras juntas. */
export function describeCaras(marca: Pick<Marca, 'simbolo' | 'estado' | 'diente'>, caras: readonly Cara[]): string {
  const nombre = nombreConEstado(marca);
  if (caras.length === 0) return `${nombre} en ${marca.diente}`;
  return `${nombre} en ${marca.diente} (${caras.map((c) => inicialCara(marca.diente, c)).join('·')})`;
}
