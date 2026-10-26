import type { Database } from '../../core/database.types';

export type EnfermedadPeriodontal = Database['public']['Enums']['enfermedad_periodontal'];
export type HistoriaRow = Database['public']['Tables']['historia_clinica']['Row'];
/** Lo que la app escribe en `historia_clinica` (el resto lo pone la base). */
export type HistoriaEscritura = Database['public']['Tables']['historia_clinica']['Update'];

export const ENFERMEDADES_PERIODONTALES: readonly EnfermedadPeriodontal[] = [
  'leve',
  'moderada',
  'severa',
];

/** Sí, No o sin responder (null): un antecedente sin responder no es un "No". */
export type SiNo = boolean | null;

/**
 * Lo que se llena en la historia, en el orden del Word (D-015). Mismos nombres que las columnas de
 * `historia_clinica`, en camelCase. Los textos vacíos son '' en la pantalla y null en la base.
 */
export interface DatosHistoria {
  motivoConsulta: string;
  enfermedadActual: string;
  signosVitales: string;

  hipertension: SiNo;
  diabetes: SiNo;
  epilepsia: SiNo;
  hepatitis: SiNo;
  trastornosGastrointestinales: SiNo;
  problemasCicatrizacion: SiNo;
  vihSida: SiNo;
  embarazada: SiNo;
  tratamientoMedico: SiNo;
  tratamientoMedicoDetalle: string;
  enfermedadImportante: SiNo;
  enfermedadImportanteDetalle: string;
  alergias: SiNo;
  alergiasDetalle: string;
  enfermedadesCardiacas: SiNo;
  enfermedadesCardiacasDetalle: string;
  antecedentesFamiliares: string;

  labios: string;
  mejillas: string;
  maxilarSuperior: string;
  maxilarInferior: string;
  lengua: string;
  paladar: string;
  piso: string;
  carrillos: string;
  glandulasSalivales: string;
  atm: string;
  ganglios: string;
  examenObservaciones: string;

  placa: number | null;
  calculo: number | null;
  gingivitis: number | null;
  enfermedadPeriodontal: EnfermedadPeriodontal | null;
  malaOclusion: string;
  fluorosis: string;
  totalDientes: number | null;
}

export interface HistoriaClinica {
  readonly id: string;
  /** "AAAA-MM-DD" */
  readonly fechaApertura: string;
  /**
   * Última edición (`actualizado_en`), o null si nunca se editó. Se manda al guardar: si en la base
   * ya es otra, alguien guardó en otro dispositivo y no se sobrescribe.
   */
  readonly version: string | null;
  readonly datos: DatosHistoria;
}

/** Antecedentes tal como los firmó el paciente (claves = columnas, como `app.antecedentes_de`). */
export type AntecedentesFirmados = Readonly<Record<string, boolean | string | null>>;

export interface FirmaDeclaracion {
  readonly id: string;
  readonly firmadoEn: string;
  readonly autora: string | null;
  readonly antecedentes: AntecedentesFirmados;
  /** URL firmada de corta duración para ver la imagen; null si no se pudo pedir. */
  readonly url: string | null;
}

/** Firma de la declaración: falta, coincide con los antecedentes o hay que firmar de nuevo (D-052). */
export type EstadoFirma = 'sin-firma' | 'vigente' | 'desactualizada';
