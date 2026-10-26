import { inject, Injectable } from '@angular/core';
import { AppError, toAppError } from '../../core/app-error';
import { SUPABASE } from '../../core/supabase';
import { fromRow, toRow } from './mapping';
import type {
  AntecedentesFirmados,
  DatosHistoria,
  FirmaDeclaracion,
  HistoriaClinica,
  HistoriaRow,
} from './models';

const FIRMA_BUCKET = 'firma';
/** Las firmas se ven con URLs firmadas de corta duración (seguridad-y-datos.md). */
const FIRMA_URL_SECONDS = 600;
const FIRMA_COLUMNS = 'id, ruta, antecedentes, firmado_en, autora:usuario!registrado_por(nombre)';
/** Esperas entre reintentos del registro de una firma ya subida. */
const RETRY_MS = [400, 1200];

/** Imagen de la firma ya subida a Storage que falta registrar. */
export interface FirmaSubida {
  readonly id: string;
  readonly ruta: string;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

interface FirmaRow {
  id: string;
  ruta: string;
  antecedentes: AntecedentesFirmados | null;
  firmado_en: string;
  autora: { nombre: string } | null;
}

export interface HistoriaCargada {
  readonly historia: HistoriaClinica | null;
  /** La última firma de la declaración (las anteriores quedan en la base). */
  readonly firma: FirmaDeclaracion | null;
  /** Ciudad de la clínica para "SANTA ROSA, dd/mm/aaaa". */
  readonly ciudad: string | null;
}

function toHistoria(row: HistoriaRow): HistoriaClinica {
  return {
    id: row.id,
    fechaApertura: row.fecha_apertura,
    version: row.actualizado_en,
    datos: fromRow(row),
  };
}

/** Lee y guarda la historia clínica de un paciente y la firma de su declaración. */
@Injectable({ providedIn: 'root' })
export class HistoriaService {
  private readonly supabase = inject(SUPABASE);

  async load(pacienteId: string): Promise<HistoriaCargada> {
    const [historia, firma, clinica] = await Promise.all([
      this.supabase
        .from('historia_clinica')
        .select('*')
        .eq('paciente_id', pacienteId)
        .maybeSingle(),
      this.supabase
        .from('firma')
        .select(FIRMA_COLUMNS)
        .eq('paciente_id', pacienteId)
        .eq('tipo', 'declaracion')
        .order('firmado_en', { ascending: false })
        .limit(1)
        .maybeSingle(),
      this.supabase.from('clinica').select('ciudad').maybeSingle(),
    ]);
    if (historia.error) throw toAppError(historia.error);
    if (firma.error) throw toAppError(firma.error);
    if (clinica.error) throw toAppError(clinica.error);
    return {
      historia: historia.data && toHistoria(historia.data),
      firma: firma.data && (await this.toFirma(firma.data as unknown as FirmaRow)),
      ciudad: clinica.data?.ciudad ?? null,
    };
  }

  /**
   * Abre la historia la primera vez y luego la actualiza (una sola por paciente). Nunca pisa lo que
   * otro dispositivo guardó después de abrirla: lanza un AppError 'conflict' (ver `version`).
   */
  async save(
    pacienteId: string,
    abierta: HistoriaClinica | null,
    datos: DatosHistoria,
  ): Promise<HistoriaClinica> {
    const fila = toRow(datos);
    if (!abierta) {
      const { data, error } = await this.supabase
        .from('historia_clinica')
        .insert({ paciente_id: pacienteId, ...fila })
        .select('*')
        .single();
      // Otro dispositivo la abrió primero (una sola historia por paciente)
      if (error)
        throw toAppError(error).kind === 'duplicate' ? new AppError('conflict') : toAppError(error);
      return toHistoria(data);
    }
    const update = this.supabase.from('historia_clinica').update(fila).eq('id', abierta.id);
    const { data, error } = await (
      abierta.version
        ? update.eq('actualizado_en', abierta.version)
        : update.is('actualizado_en', null)
    )
      .select('*')
      .maybeSingle();
    if (error) throw toAppError(error);
    // Ninguna fila con esa versión: alguien guardó en otro dispositivo
    if (!data) throw new AppError('conflict');
    return toHistoria(data);
  }

  /**
   * Primer paso de la firma: sube la imagen. Las imágenes no se borran ni se sobrescriben, así que
   * si el registro falla, se vuelve a registrar esta misma (`registerDeclaration`), sin subir otra.
   */
  async uploadSignature(clinicaId: string, pacienteId: string, imagen: Blob): Promise<FirmaSubida> {
    const id = crypto.randomUUID();
    const ruta = `${clinicaId}/${pacienteId}/${id}.png`;
    const { error } = await this.supabase.storage
      .from(FIRMA_BUCKET)
      .upload(ruta, imagen, { contentType: 'image/png', upsert: false });
    if (error) throw toAppError(error);
    return { id, ruta };
  }

  /**
   * Segundo paso: registra la firma subida. La base copia los antecedentes guardados en ese momento,
   * así que la historia tiene que estar guardada antes (D-052). Se reintenta solo: el id es el de la
   * imagen, así que un reintento nunca duplica la firma.
   */
  async registerDeclaration(pacienteId: string, subida: FirmaSubida): Promise<FirmaDeclaracion> {
    for (let intento = 0; ; intento++) {
      const { data, error } = await this.supabase
        .from('firma')
        .insert({ id: subida.id, paciente_id: pacienteId, tipo: 'declaracion', ruta: subida.ruta })
        .select(FIRMA_COLUMNS)
        .single();
      if (!error) return this.toFirma(data as unknown as FirmaRow);
      const appError = toAppError(error);
      // Un intento anterior sí llegó, pero se perdió la respuesta: ya está registrada
      if (appError.kind === 'duplicate') return this.getFirma(subida.id);
      if (intento >= RETRY_MS.length || appError.kind !== 'offline') throw appError;
      await wait(RETRY_MS[intento]);
    }
  }

  private async getFirma(id: string): Promise<FirmaDeclaracion> {
    const { data, error } = await this.supabase
      .from('firma')
      .select(FIRMA_COLUMNS)
      .eq('id', id)
      .single();
    if (error) throw toAppError(error);
    return this.toFirma(data as unknown as FirmaRow);
  }

  private async toFirma(row: FirmaRow): Promise<FirmaDeclaracion> {
    const { data } = await this.supabase.storage
      .from(FIRMA_BUCKET)
      .createSignedUrl(row.ruta, FIRMA_URL_SECONDS);
    return {
      id: row.id,
      firmadoEn: row.firmado_en,
      autora: row.autora?.nombre ?? null,
      antecedentes: row.antecedentes ?? {},
      url: data?.signedUrl ?? null,
    };
  }
}
