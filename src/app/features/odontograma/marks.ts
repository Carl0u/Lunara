import type { Color, Estado, Marca, RegistroOdontograma, Simbolo } from './models';
import { filaDe } from './teeth';

/** Símbolos que van en una cara (D-037); el resto marca el diente completo. */
export const SIMBOLOS_DE_CARA: readonly Simbolo[] = ['caries', 'obturado'];
/** Símbolos con rojo y azul según el estado (D-046a). */
export const SIMBOLOS_CON_ESTADO: readonly Simbolo[] = [
  'endodoncia',
  'corona',
  'protesis_fija',
  'protesis_removible',
  'protesis_total',
];
export const SIMBOLOS_DE_RANGO: readonly Simbolo[] = ['protesis_fija', 'protesis_removible'];

const ROJOS: readonly Simbolo[] = ['caries', 'sellante_necesario', 'extraccion_indicada', 'perdida_otra_causa'];

/** Rojo = por hacer o hallazgo; azul = realizado o existente. La pérdida por otra causa va en el rojo de la leyenda. */
export function colorDe(simbolo: Simbolo, estado: Estado | null): Color {
  if (SIMBOLOS_CON_ESTADO.includes(simbolo)) return estado === 'realizado' ? 'azul' : 'rojo';
  return ROJOS.includes(simbolo) ? 'rojo' : 'azul';
}

/**
 * Qué marca reemplaza a cuál (D-046d): en una cara, la última; sellante, ausencia (X, X azul, ⊗),
 * endodoncia y corona son grupos aparte que conviven; cada prótesis por su tramo o su arcada.
 */
function clave(marca: Marca): string {
  const d = marca.diente;
  switch (marca.simbolo) {
    case 'caries':
    case 'obturado':
      return `cara:${d}:${marca.cara}`;
    case 'sellante_necesario':
    case 'sellante_realizado':
      return `sellante:${d}`;
    case 'extraccion_indicada':
    case 'perdida_caries':
    case 'perdida_otra_causa':
      return `ausencia:${d}`;
    case 'endodoncia':
    case 'corona':
      return `${marca.simbolo}:${d}`;
    case 'protesis_fija':
    case 'protesis_removible': {
      const [a, b] = [d, marca.dienteHasta ?? d].sort((x, y) => x - y);
      return `${marca.simbolo}:${a}-${b}`;
    }
    case 'protesis_total':
      return `protesis_total:${filaDe(d)?.fila}`;
  }
}

/**
 * Estado actual del odontograma: las marcas no anuladas, quedándose con la última de cada grupo.
 * Si se anula la última, vuelve a verse la anterior (por ejemplo, una caries bajo una obturación anulada).
 */
export function marcasVigentes(registros: readonly RegistroOdontograma[]): Marca[] {
  const anuladas = new Set(registros.map((r) => r.anulaA).filter((id): id is string => id !== null));
  const vigentes = new Map<string, Marca>();
  const ordenados = [...registros].sort((a, b) => a.registradoEn.localeCompare(b.registradoEn));
  for (const registro of ordenados) {
    if (registro.simbolo === null || anuladas.has(registro.id)) continue;
    const marca = registro as Marca;
    const key = clave(marca);
    vigentes.delete(key);
    vigentes.set(key, marca);
  }
  return [...vigentes.values()];
}
