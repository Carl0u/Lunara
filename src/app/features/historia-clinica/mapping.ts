import type {
  AntecedentesFirmados,
  DatosHistoria,
  EstadoFirma,
  FirmaDeclaracion,
  HistoriaEscritura,
  HistoriaRow,
  SiNo,
} from './models';

type Clave = keyof DatosHistoria;

/** Antecedentes personales del Word, en su orden. Los que dicen "Especifique" llevan su detalle. */
export const ANTECEDENTES: readonly { readonly clave: Clave; readonly detalle?: Clave }[] = [
  { clave: 'hipertension' },
  { clave: 'diabetes' },
  { clave: 'epilepsia' },
  { clave: 'hepatitis' },
  { clave: 'trastornosGastrointestinales' },
  { clave: 'problemasCicatrizacion' },
  { clave: 'vihSida' },
  { clave: 'embarazada' },
  { clave: 'tratamientoMedico', detalle: 'tratamientoMedicoDetalle' },
  { clave: 'enfermedadImportante', detalle: 'enfermedadImportanteDetalle' },
  { clave: 'alergias', detalle: 'alergiasDetalle' },
  { clave: 'enfermedadesCardiacas', detalle: 'enfermedadesCardiacasDetalle' },
];

/** Los 11 elementos del examen del sistema estomatognático, en el orden del Word. */
export const EXAMEN: readonly Clave[] = [
  'labios',
  'mejillas',
  'maxilarSuperior',
  'maxilarInferior',
  'lengua',
  'paladar',
  'piso',
  'carrillos',
  'glandulasSalivales',
  'atm',
  'ganglios',
];

const TEXTOS: readonly Clave[] = [
  'motivoConsulta',
  'enfermedadActual',
  'signosVitales',
  'tratamientoMedicoDetalle',
  'enfermedadImportanteDetalle',
  'alergiasDetalle',
  'enfermedadesCardiacasDetalle',
  'antecedentesFamiliares',
  ...EXAMEN,
  'examenObservaciones',
  'malaOclusion',
  'fluorosis',
];
const OTROS: readonly Clave[] = [
  ...ANTECEDENTES.map((a) => a.clave),
  'placa',
  'calculo',
  'gingivitis',
  'enfermedadPeriodontal',
  'totalDientes',
];

/** Lo firmado: los antecedentes personales con su detalle y los familiares (`app.antecedentes_de`). */
const FIRMADOS: readonly Clave[] = [
  ...ANTECEDENTES.flatMap((a) => (a.detalle ? [a.clave, a.detalle] : [a.clave])),
  'antecedentesFamiliares',
];

/** "tratamientoMedicoDetalle" → "tratamiento_medico_detalle": el nombre de la columna. */
export function columna(clave: Clave): string {
  return clave.replace(/[A-Z]/g, (letra) => `_${letra.toLowerCase()}`);
}

export function historiaVacia(): DatosHistoria {
  const vacia: Record<string, string | null> = {};
  for (const clave of TEXTOS) vacia[clave] = '';
  for (const clave of OTROS) vacia[clave] = null;
  return vacia as unknown as DatosHistoria;
}

/**
 * Lo que se guarda: textos sin espacios sobrantes y vacíos como null. "Especifique" solo se guarda
 * si la respuesta es Sí (si se cambió a No, el texto escrito antes no queda en la base).
 */
export function toRow(datos: DatosHistoria): HistoriaEscritura {
  const fila: Record<string, string | number | boolean | null> = {};
  for (const clave of TEXTOS) fila[columna(clave)] = (datos[clave] as string).trim() || null;
  for (const clave of OTROS) fila[columna(clave)] = datos[clave] as SiNo | number | string | null;
  for (const { clave, detalle } of ANTECEDENTES) {
    if (detalle && datos[clave] !== true) fila[columna(detalle)] = null;
  }
  return fila as HistoriaEscritura;
}

export function fromRow(row: HistoriaRow): DatosHistoria {
  const fuente = row as unknown as Record<string, string | number | boolean | null>;
  const datos: Record<string, string | number | boolean | null> = {};
  for (const clave of TEXTOS) datos[clave] = (fuente[columna(clave)] as string | null) ?? '';
  for (const clave of OTROS) datos[clave] = fuente[columna(clave)] ?? null;
  return datos as unknown as DatosHistoria;
}

/** Los antecedentes de la pantalla con la misma forma que la foto que guarda la base al firmar. */
export function antecedentesActuales(datos: DatosHistoria): AntecedentesFirmados {
  const fila = toRow(datos) as Record<string, boolean | string | null>;
  return Object.fromEntries(FIRMADOS.map((clave) => [columna(clave), fila[columna(clave)]]));
}

/** Si algo de lo firmado cambió, la firma ya no avala la historia: hay que firmar de nuevo (D-052). */
export function estadoFirma(firma: FirmaDeclaracion | null, datos: DatosHistoria): EstadoFirma {
  if (!firma) return 'sin-firma';
  const actuales = antecedentesActuales(datos);
  const igual = Object.keys(actuales).every(
    (clave) => (firma.antecedentes[clave] ?? null) === actuales[clave],
  );
  return igual ? 'vigente' : 'desactualizada';
}
