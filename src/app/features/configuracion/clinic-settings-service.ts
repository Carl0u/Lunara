import { inject, Injectable } from '@angular/core';
import { SUPABASE } from '../../core/supabase';
import type { Configuracion, DatosClinica, HorarioAtencion, Servicio } from './models';
import { toHourMinute } from './schedule';

const LOGO_BUCKET = 'clinica';
export const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'] as const;
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
/** Las URL firmadas del logo duran poco (seguridad-y-datos.md). */
const LOGO_URL_SECONDS = 10 * 60;

const CLINIC_COLUMNS =
  'id, nombre_comercial, direccion, ciudad, telefono, encabezado_linea_1, encabezado_linea_2, logo_ruta, pausa_inicio, pausa_fin';
const SERVICE_COLUMNS = 'id, nombre, activo, orden';

/** 'duplicate': ya existe un servicio con ese nombre (restricción única de la base). */
export class SettingsError extends Error {
  constructor(readonly kind: 'duplicate' | 'failed') {
    super(kind);
  }
}

function fail(error: { code?: string } | null): never {
  throw new SettingsError(error?.code === '23505' ? 'duplicate' : 'failed');
}

/** Texto vacío → null, para no guardar cadenas vacías. */
function emptyToNull(value: string | null): string | null {
  const trimmed = value?.trim() ?? '';
  return trimmed === '' ? null : trimmed;
}

@Injectable({ providedIn: 'root' })
export class ClinicSettingsService {
  private readonly supabase = inject(SUPABASE);

  async load(clinicaId: string): Promise<Configuracion> {
    const [clinica, horario, servicios] = await Promise.all([
      this.supabase.from('clinica').select(CLINIC_COLUMNS).eq('id', clinicaId).single(),
      this.supabase.from('horario_atencion').select('dia_semana, abre, cierra').order('dia_semana'),
      this.supabase.from('servicio').select(SERVICE_COLUMNS).order('orden').order('nombre'),
    ]);
    if (clinica.error) fail(clinica.error);
    if (horario.error) fail(horario.error);
    if (servicios.error) fail(servicios.error);

    const c = clinica.data;
    return {
      clinica: {
        id: c.id,
        nombreComercial: c.nombre_comercial,
        direccion: c.direccion,
        ciudad: c.ciudad,
        telefono: c.telefono,
        encabezadoLinea1: c.encabezado_linea_1,
        encabezadoLinea2: c.encabezado_linea_2,
        logoRuta: c.logo_ruta,
        pausaInicio: c.pausa_inicio && toHourMinute(c.pausa_inicio),
        pausaFin: c.pausa_fin && toHourMinute(c.pausa_fin),
      },
      horario: horario.data.map((h) => ({
        diaSemana: h.dia_semana,
        abre: toHourMinute(h.abre),
        cierra: toHourMinute(h.cierra),
      })),
      servicios: servicios.data,
    };
  }

  async saveClinic(clinicaId: string, datos: DatosClinica): Promise<DatosClinica> {
    const saved: DatosClinica = {
      nombreComercial: datos.nombreComercial.trim(),
      direccion: emptyToNull(datos.direccion),
      ciudad: emptyToNull(datos.ciudad),
      telefono: emptyToNull(datos.telefono),
      encabezadoLinea1: emptyToNull(datos.encabezadoLinea1),
      encabezadoLinea2: emptyToNull(datos.encabezadoLinea2),
    };
    const { error } = await this.supabase
      .from('clinica')
      .update({
        nombre_comercial: saved.nombreComercial,
        direccion: saved.direccion,
        ciudad: saved.ciudad,
        telefono: saved.telefono,
        encabezado_linea_1: saved.encabezadoLinea1,
        encabezado_linea_2: saved.encabezadoLinea2,
      })
      .eq('id', clinicaId);
    if (error) fail(error);
    return saved;
  }

  /** Horario semanal y pausa en una sola transacción (función guardar_horario). */
  async saveSchedule(
    horario: readonly HorarioAtencion[],
    pausa: { inicio: string; fin: string } | null,
  ): Promise<void> {
    const { error } = await this.supabase.rpc('guardar_horario', {
      p_dias: horario.map((h) => ({ dia_semana: h.diaSemana, abre: h.abre, cierra: h.cierra })),
      // Sin pausa no se envían: la función las deja en null
      p_pausa_inicio: pausa?.inicio,
      p_pausa_fin: pausa?.fin,
    });
    if (error) fail(error);
  }

  /** Sube (o reemplaza) el logo en la carpeta de la clínica y guarda su ruta. */
  async uploadLogo(clinicaId: string, file: File): Promise<string> {
    const path = `${clinicaId}/logo`;
    const upload = await this.supabase.storage
      .from(LOGO_BUCKET)
      .upload(path, file, { upsert: true, contentType: file.type });
    if (upload.error) fail(null);

    const { error } = await this.supabase
      .from('clinica')
      .update({ logo_ruta: path })
      .eq('id', clinicaId);
    if (error) fail(error);
    return path;
  }

  async logoUrl(path: string): Promise<string | null> {
    const { data, error } = await this.supabase.storage
      .from(LOGO_BUCKET)
      .createSignedUrl(path, LOGO_URL_SECONDS);
    return error ? null : data.signedUrl;
  }

  async addService(nombre: string, orden: number): Promise<Servicio> {
    const { data, error } = await this.supabase
      .from('servicio')
      .insert({ nombre: nombre.trim(), orden })
      .select(SERVICE_COLUMNS)
      .single();
    if (error) fail(error);
    return data;
  }

  async updateService(
    id: string,
    changes: Partial<Pick<Servicio, 'nombre' | 'activo'>>,
  ): Promise<Servicio> {
    const { data, error } = await this.supabase
      .from('servicio')
      .update(changes.nombre === undefined ? changes : { ...changes, nombre: changes.nombre.trim() })
      .eq('id', id)
      .select(SERVICE_COLUMNS)
      .single();
    if (error) fail(error);
    return data;
  }
}
