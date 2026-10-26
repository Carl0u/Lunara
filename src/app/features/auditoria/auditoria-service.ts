import { inject, Injectable } from '@angular/core';
import { toAppError } from '../../core/app-error';
import { SUPABASE } from '../../core/supabase';
import { searchTerms } from '../pacientes/search';
import type { AccionAuditoria, EntradaAuditoria, PaginaAuditoria } from './models';

/** Entradas por página: la más reciente primero, y "Ver más" para las anteriores. */
export const PAGE_SIZE = 50;

const COLUMNS =
  'id, registrado_en, tabla, accion, detalle, usuaria:usuario(nombre), paciente(id, nombres, apellidos, numero_historia)';
/** Para filtrar por paciente, solo las entradas que tienen uno (inner join). */
const COLUMNS_POR_PACIENTE =
  'id, registrado_en, tabla, accion, detalle, usuaria:usuario(nombre), paciente!inner(id, nombres, apellidos, numero_historia, busqueda)';

interface Row {
  id: number;
  registrado_en: string;
  tabla: string;
  accion: AccionAuditoria;
  detalle: Record<string, unknown> | null;
  usuaria: { nombre: string } | null;
  paciente: { id: string; nombres: string; apellidos: string; numero_historia: number } | null;
}

function toEntrada(row: Row): EntradaAuditoria {
  return {
    id: row.id,
    registradoEn: row.registrado_en,
    usuaria: row.usuaria?.nombre ?? null,
    paciente: row.paciente && {
      id: row.paciente.id,
      nombre: `${row.paciente.nombres} ${row.paciente.apellidos}`,
      numeroHistoria: row.paciente.numero_historia,
    },
    tabla: row.tabla,
    accion: row.accion,
    detalle: row.detalle,
  };
}

/** Lee el registro de auditoría (solo lectura) y registra la apertura de una ficha (AM 5216). */
@Injectable({ providedIn: 'root' })
export class AuditoriaService {
  private readonly supabase = inject(SUPABASE);

  /**
   * Una página del registro, la más reciente primero. `antesDe` es el id de la última entrada ya
   * mostrada; `paciente` filtra por nombre, apellido, cédula o celular, sin acentos.
   */
  async list(filtro: { paciente?: string; antesDe?: number } = {}): Promise<PaginaAuditoria> {
    const terminos = searchTerms(filtro.paciente ?? '');
    let request = this.supabase
      .from('auditoria')
      .select(terminos.length ? COLUMNS_POR_PACIENTE : COLUMNS)
      .order('id', { ascending: false })
      .limit(PAGE_SIZE + 1);
    for (const termino of terminos) request = request.ilike('paciente.busqueda', `%${termino}%`);
    if (filtro.antesDe) request = request.lt('id', filtro.antesDe);
    const { data, error } = await request;
    if (error) throw toAppError(error);
    const filas = data as unknown as Row[];
    return { entradas: filas.slice(0, PAGE_SIZE).map(toEntrada), hayMas: filas.length > PAGE_SIZE };
  }

  /**
   * Deja constancia de que la usuaria abrió la ficha. Si falla (sin conexión), no interrumpe a la
   * odontóloga: la ficha se sigue mostrando.
   */
  async registerOpening(pacienteId: string): Promise<void> {
    await this.supabase.rpc('registrar_apertura', { p_paciente: pacienteId });
  }
}
