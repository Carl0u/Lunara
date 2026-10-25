import type { Database } from '../../core/database.types';

export type TipoDocumento = Database['public']['Enums']['tipo_documento'];
export type CanalLlegada = Database['public']['Enums']['canal_llegada'];

export const TIPOS_DOCUMENTO: readonly TipoDocumento[] = ['cedula', 'pasaporte', 'sin_documento'];
export const CANALES_LLEGADA: readonly CanalLlegada[] = [
  'whatsapp',
  'llamada',
  'instagram',
  'agenda_online',
  'referido',
];

/** Modelo de dominio (mismos nombres que la tabla `paciente`, en camelCase). */
export interface Paciente {
  readonly id: string;
  readonly numeroHistoria: number;
  readonly nombres: string;
  readonly apellidos: string;
  readonly tipoDocumento: TipoDocumento;
  readonly numeroDocumento: string | null;
  /** "AAAA-MM-DD" */
  readonly fechaNacimiento: string;
  readonly profesion: string | null;
  readonly celular: string;
  readonly correo: string | null;
  readonly canalLlegada: CanalLlegada | null;
  readonly activo: boolean;
}

/** Lo que se escribe en el formulario; el N° de historia lo asigna la base. */
export type DatosPaciente = Omit<Paciente, 'id' | 'numeroHistoria' | 'activo'>;

/** El paciente que ya tiene un documento repetido. */
export interface PacienteExistente {
  readonly id: string;
  readonly nombreCompleto: string;
  readonly numeroHistoria: number;
}
