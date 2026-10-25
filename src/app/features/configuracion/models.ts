/** Modelos de dominio de la configuración (mismos nombres que las tablas, en camelCase). */
export interface ClinicaConfiguracion {
  readonly id: string;
  readonly nombreComercial: string;
  readonly direccion: string | null;
  readonly ciudad: string | null;
  readonly telefono: string | null;
  readonly encabezadoLinea1: string | null;
  readonly encabezadoLinea2: string | null;
  readonly logoRuta: string | null;
  /** "HH:MM" */
  readonly pausaInicio: string | null;
  readonly pausaFin: string | null;
}

export type DatosClinica = Pick<
  ClinicaConfiguracion,
  'nombreComercial' | 'direccion' | 'ciudad' | 'telefono' | 'encabezadoLinea1' | 'encabezadoLinea2'
>;

export interface HorarioAtencion {
  /** ISO 8601: 1 = lunes … 7 = domingo */
  readonly diaSemana: number;
  /** "HH:MM" */
  readonly abre: string;
  readonly cierra: string;
}

export interface Servicio {
  readonly id: string;
  readonly nombre: string;
  readonly activo: boolean;
  readonly orden: number;
}

export interface Configuracion {
  readonly clinica: ClinicaConfiguracion;
  readonly horario: readonly HorarioAtencion[];
  readonly servicios: readonly Servicio[];
}
