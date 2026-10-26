import { inject, Injectable } from '@angular/core';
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
  return { id: row.id, fechaApertura: row.fecha_apertura, datos: fromRow(row) };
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
    if (historia.error) throw historia.error;
    if (firma.error) throw firma.error;
    if (clinica.error) throw clinica.error;
    return {
      historia: historia.data && toHistoria(historia.data),
      firma: firma.data && (await this.toFirma(firma.data as unknown as FirmaRow)),
      ciudad: clinica.data?.ciudad ?? null,
    };
  }

  /** Abre la historia la primera vez y luego la actualiza (una sola por paciente). */
  async save(
    pacienteId: string,
    id: string | null,
    datos: DatosHistoria,
  ): Promise<HistoriaClinica> {
    const fila = toRow(datos);
    const { data, error } = id
      ? await this.supabase.from('historia_clinica').update(fila).eq('id', id).select('*').single()
      : await this.supabase
          .from('historia_clinica')
          .insert({ paciente_id: pacienteId, ...fila })
          .select('*')
          .single();
    if (error) throw error;
    return toHistoria(data);
  }

  /**
   * Sube la imagen y registra la firma. La base copia los antecedentes guardados en ese momento,
   * así que la historia tiene que estar guardada antes (D-052).
   */
  async signDeclaration(
    clinicaId: string,
    pacienteId: string,
    imagen: Blob,
  ): Promise<FirmaDeclaracion> {
    const id = crypto.randomUUID();
    const ruta = `${clinicaId}/${pacienteId}/${id}.png`;
    const upload = await this.supabase.storage
      .from(FIRMA_BUCKET)
      .upload(ruta, imagen, { contentType: 'image/png', upsert: false });
    if (upload.error) throw upload.error;

    const { data, error } = await this.supabase
      .from('firma')
      .insert({ id, paciente_id: pacienteId, tipo: 'declaracion', ruta })
      .select(FIRMA_COLUMNS)
      .single();
    if (error) throw error;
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
