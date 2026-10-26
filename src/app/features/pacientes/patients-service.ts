import { inject, Injectable } from '@angular/core';
import { AppError, toAppError } from '../../core/app-error';
import type { Database } from '../../core/database.types';
import { SUPABASE } from '../../core/supabase';
import type { DatosPaciente, Paciente, PacienteExistente } from './models';
import { searchTerms } from './search';

type PacienteRow = Database['public']['Tables']['paciente']['Row'];
type PacienteRowDatos = Pick<
  PacienteRow,
  | 'nombres'
  | 'apellidos'
  | 'tipo_documento'
  | 'numero_documento'
  | 'fecha_nacimiento'
  | 'profesion'
  | 'celular'
  | 'correo'
  | 'canal_llegada'
>;

const COLUMNS =
  'id, numero_historia, nombres, apellidos, tipo_documento, numero_documento, fecha_nacimiento, profesion, celular, correo, canal_llegada, activo';
/** La lista muestra hasta 50 pacientes; con más, se busca. */
export const SEARCH_LIMIT = 50;

/** Un documento repetido trae, en `detail`, al paciente que ya lo tiene. */
export type PatientError = AppError<PacienteExistente>;

function toPaciente(
  row: Pick<PacienteRow, keyof PacienteRowDatos | 'id' | 'numero_historia' | 'activo'>,
): Paciente {
  return {
    id: row.id,
    numeroHistoria: row.numero_historia,
    nombres: row.nombres,
    apellidos: row.apellidos,
    tipoDocumento: row.tipo_documento,
    numeroDocumento: row.numero_documento,
    fechaNacimiento: row.fecha_nacimiento,
    profesion: row.profesion,
    celular: row.celular,
    correo: row.correo,
    canalLlegada: row.canal_llegada,
    activo: row.activo,
  };
}

function emptyToNull(value: string | null): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

/** Limpia lo escrito: sin espacios sobrantes, pasaporte en mayúsculas, correo en minúsculas. */
function toRow(datos: DatosPaciente): PacienteRowDatos {
  const numero = emptyToNull(datos.numeroDocumento);
  return {
    nombres: datos.nombres.trim(),
    apellidos: datos.apellidos.trim(),
    tipo_documento: datos.tipoDocumento,
    numero_documento:
      datos.tipoDocumento === 'sin_documento'
        ? null
        : datos.tipoDocumento === 'pasaporte'
          ? (numero?.toUpperCase() ?? null)
          : numero,
    fecha_nacimiento: datos.fechaNacimiento,
    profesion: emptyToNull(datos.profesion),
    celular: datos.celular.trim(),
    correo: emptyToNull(datos.correo)?.toLowerCase() ?? null,
    canal_llegada: datos.canalLlegada,
  };
}

@Injectable({ providedIn: 'root' })
export class PatientsService {
  private readonly supabase = inject(SUPABASE);

  /** Busca por nombre, apellido, documento o celular; cada palabra debe aparecer (RF-06). */
  async search(query: string): Promise<Paciente[]> {
    let request = this.supabase
      .from('paciente')
      .select(COLUMNS)
      .order('apellidos')
      .order('nombres')
      .limit(SEARCH_LIMIT);
    for (const term of searchTerms(query)) {
      request = request.ilike('busqueda', `%${term}%`);
    }
    const { data, error } = await request;
    if (error) throw toAppError(error);
    return data.map(toPaciente);
  }

  async get(id: string): Promise<Paciente> {
    const { data, error } = await this.supabase
      .from('paciente')
      .select(COLUMNS)
      .eq('id', id)
      .maybeSingle();
    if (error) throw toAppError(error);
    if (!data) throw new AppError('not-found');
    return toPaciente(data);
  }

  async create(datos: DatosPaciente): Promise<Paciente> {
    const row = toRow(datos);
    const { data, error } = await this.supabase
      .from('paciente')
      .insert(row)
      .select(COLUMNS)
      .single();
    if (error) throw await this.toError(error, row.numero_documento);
    return toPaciente(data);
  }

  async update(id: string, datos: DatosPaciente): Promise<Paciente> {
    const row = toRow(datos);
    const { data, error } = await this.supabase
      .from('paciente')
      .update(row)
      .eq('id', id)
      .select(COLUMNS)
      .single();
    if (error) throw await this.toError(error, row.numero_documento);
    return toPaciente(data);
  }

  /** Documento repetido (índice único): busca quién lo tiene para mostrarlo. */
  private async toError(
    error: unknown,
    numeroDocumento: string | null,
  ): Promise<AppError<unknown>> {
    const appError = toAppError(error);
    if (appError.kind !== 'duplicate' || !numeroDocumento) return appError;
    const { data } = await this.supabase
      .from('paciente')
      .select('id, nombres, apellidos, numero_historia')
      .eq('numero_documento', numeroDocumento)
      .maybeSingle();
    return new AppError<PacienteExistente>(
      'duplicate',
      data
        ? {
            id: data.id,
            nombreCompleto: `${data.nombres} ${data.apellidos}`,
            numeroHistoria: data.numero_historia,
          }
        : null,
    );
  }
}
