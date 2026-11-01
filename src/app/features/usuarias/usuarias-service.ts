import { inject, Injectable } from '@angular/core';
import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js';
import { AppError, toAppError } from '../../core/app-error';
import { SUPABASE } from '../../core/supabase';
import type { UsuariaClinica, UsuariasRechazo } from './models';

const COLUMNS = 'id, nombre_usuario, nombre, activo, es_propietaria, debe_cambiar_contrasena';

const RECHAZOS: readonly string[] = [
  'unauthorized',
  'invalid-request',
  'own-account',
  'owner',
  'wrong-password',
  'same-password',
  'weak-password',
] satisfies UsuariasRechazo[];

type Peticion =
  | { action: 'create'; username: string; name: string }
  | { action: 'reset-password' | 'deactivate' | 'reactivate'; userId: string }
  | { action: 'rename'; name: string }
  | { action: 'change-password'; next: string; current?: string };

/** Código de error de la Edge Function → modelo de la app. */
function fromFunction(codigo: unknown): AppError<UsuariasRechazo> {
  if (codigo === 'username-taken') return new AppError('duplicate');
  if (codigo === 'not-found') return new AppError('not-found');
  if (typeof codigo === 'string' && RECHAZOS.includes(codigo)) {
    return new AppError('rejected', codigo as UsuariasRechazo);
  }
  return new AppError('failed');
}

/**
 * Usuarias de la clínica (D-032). Se leen de la tabla; todo cambio pasa por la Edge Function
 * `usuarias`, que valida la sesión y deja el rastro en la auditoría. La service_role nunca llega aquí.
 */
@Injectable({ providedIn: 'root' })
export class UsuariasService {
  private readonly supabase = inject(SUPABASE);

  /** Todas, activas y desactivadas: la propietaria primero y luego en el orden en que se crearon. */
  async list(): Promise<UsuariaClinica[]> {
    const { data, error } = await this.supabase
      .from('usuario')
      .select(COLUMNS)
      .order('es_propietaria', { ascending: false })
      .order('creado_en', { ascending: true })
      .order('nombre', { ascending: true });
    if (error) throw toAppError(error);
    return data.map((row) => ({
      id: row.id,
      nombreUsuario: row.nombre_usuario,
      nombre: row.nombre,
      activo: row.activo,
      esPropietaria: row.es_propietaria,
      debeCambiarContrasena: row.debe_cambiar_contrasena,
    }));
  }

  /** Crea la usuaria y devuelve su contraseña temporal, que se muestra una sola vez. */
  async create(nombreUsuario: string, nombre: string): Promise<string> {
    const { temporaryPassword } = await this.invoke<{ temporaryPassword: string }>({
      action: 'create',
      username: nombreUsuario,
      name: nombre,
    });
    return temporaryPassword;
  }

  /** Le pone una contraseña temporal nueva (cierra sus sesiones abiertas) y la devuelve. */
  async resetPassword(id: string): Promise<string> {
    const { temporaryPassword } = await this.invoke<{ temporaryPassword: string }>({
      action: 'reset-password',
      userId: id,
    });
    return temporaryPassword;
  }

  async setActive(id: string, activo: boolean): Promise<void> {
    await this.invoke({ action: activo ? 'reactivate' : 'deactivate', userId: id });
  }

  /** La usuaria de la sesión cambia su nombre visible. */
  async rename(nombre: string): Promise<void> {
    await this.invoke({ action: 'rename', name: nombre });
  }

  /**
   * La usuaria de la sesión cambia su contraseña. La actual no se pide con una contraseña temporal.
   * Auth cierra después todas sus sesiones: hay que volver a entrar con la nueva.
   */
  async changePassword(nueva: string, actual?: string): Promise<void> {
    await this.invoke({ action: 'change-password', next: nueva, current: actual });
  }

  private async invoke<T = Record<string, never>>(body: Peticion): Promise<T> {
    const { data, error } = await this.supabase.functions.invoke<T>('usuarias', { body });
    if (!error) return data as T;
    if (error instanceof FunctionsHttpError) {
      const respuesta: unknown = await (error.context as Response).json().catch(() => null);
      throw fromFunction((respuesta as { error?: unknown } | null)?.error);
    }
    if (error instanceof FunctionsFetchError) throw new AppError('offline', null, { cause: error });
    throw toAppError(error);
  }
}
