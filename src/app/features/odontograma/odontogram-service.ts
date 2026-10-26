import { inject, Injectable } from '@angular/core';
import { toAppError } from '../../core/app-error';
import { SUPABASE } from '../../core/supabase';
import type { Marca, NuevaMarca, RegistroOdontograma } from './models';

const COLUMNS =
  'id, diente, diente_hasta, cara, simbolo, estado, anula_a, registrado_en, autora:usuario!registrado_por(nombre)';

interface Row {
  id: string;
  diente: number;
  diente_hasta: number | null;
  cara: RegistroOdontograma['cara'];
  simbolo: RegistroOdontograma['simbolo'];
  estado: RegistroOdontograma['estado'];
  anula_a: string | null;
  registrado_en: string;
  autora: { nombre: string } | null;
}

function toRegistro(row: Row): RegistroOdontograma {
  return {
    id: row.id,
    diente: row.diente,
    dienteHasta: row.diente_hasta,
    cara: row.cara,
    simbolo: row.simbolo,
    estado: row.estado,
    anulaA: row.anula_a,
    registradoEn: row.registrado_en,
    autora: row.autora?.nombre ?? null,
  };
}

/** Lee y escribe `odontograma_registro`. Solo inserta: nunca edita ni borra (RNF-04). */
@Injectable({ providedIn: 'root' })
export class OdontogramService {
  private readonly supabase = inject(SUPABASE);

  async list(pacienteId: string): Promise<RegistroOdontograma[]> {
    const { data, error } = await this.supabase
      .from('odontograma_registro')
      .select(COLUMNS)
      .eq('paciente_id', pacienteId)
      .order('registrado_en');
    if (error) throw toAppError(error);
    return (data as unknown as Row[]).map(toRegistro);
  }

  /** Guarda varias marcas juntas (por ejemplo, caries en M, O y D). El id lo genera la app. */
  async mark(pacienteId: string, marcas: readonly NuevaMarca[]): Promise<RegistroOdontograma[]> {
    const rows = marcas.map((m) => ({
      id: crypto.randomUUID(),
      paciente_id: pacienteId,
      diente: m.diente,
      diente_hasta: m.dienteHasta ?? null,
      cara: m.cara ?? null,
      simbolo: m.simbolo,
      estado: m.estado ?? null,
    }));
    const { data, error } = await this.supabase
      .from('odontograma_registro')
      .insert(rows)
      .select(COLUMNS);
    if (error) throw toAppError(error);
    return (data as unknown as Row[]).map(toRegistro);
  }

  /** Anula marcas con registros nuevos que apuntan a ellas: salen del odontograma, quedan en el historial. */
  async annul(pacienteId: string, marcas: readonly Marca[]): Promise<RegistroOdontograma[]> {
    const rows = marcas.map((m) => ({
      id: crypto.randomUUID(),
      paciente_id: pacienteId,
      diente: m.diente,
      anula_a: m.id,
    }));
    const { data, error } = await this.supabase
      .from('odontograma_registro')
      .insert(rows)
      .select(COLUMNS);
    if (error) throw toAppError(error);
    return (data as unknown as Row[]).map(toRegistro);
  }
}
