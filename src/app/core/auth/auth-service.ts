import { computed, inject, Injectable, signal } from '@angular/core';
import { isAuthApiError } from '@supabase/supabase-js';
import { SUPABASE } from '../supabase';
import { isValidUsername, normalizeUsername, toInternalEmail } from './username';
import type { SessionContext } from './usuario';

export type SignInResult = 'ok' | 'invalid-credentials' | 'unconfirmed' | 'inactive' | 'failed';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SUPABASE);
  private readonly context = signal<SessionContext | null>(null);

  /** Usuaria y clínica de la sesión; null si nadie ingresó. */
  readonly session = this.context.asReadonly();
  readonly isSignedIn = computed(() => this.context() !== null);

  /** Recupera la sesión guardada al abrir la app (D-040). Se llama una vez al arrancar. */
  async restore(): Promise<void> {
    this.supabase.auth.onAuthStateChange((event) => {
      // Sin llamadas a Supabase aquí: supabase-js se bloquea si se espera otra llamada en este callback.
      if (event === 'SIGNED_OUT') this.context.set(null);
    });
    const { data } = await this.supabase.auth.getSession();
    if (data.session) await this.loadContext(data.session.user.id);
  }

  async signIn(rawUsername: string, password: string): Promise<SignInResult> {
    const username = normalizeUsername(rawUsername);
    if (!isValidUsername(username)) return 'invalid-credentials';

    const { data, error } = await this.supabase.auth.signInWithPassword({
      email: toInternalEmail(username),
      password,
    });
    if (error) {
      if (!isAuthApiError(error)) return 'failed';
      if (error.code === 'invalid_credentials') return 'invalid-credentials';
      if (error.code === 'email_not_confirmed') return 'unconfirmed';
      return 'failed';
    }
    return this.loadContext(data.user.id);
  }

  /** Refleja en el encabezado un cambio de nombre hecho en Configuración. */
  updateClinicName(nombreComercial: string): void {
    this.context.update((current) =>
      current ? { ...current, clinica: { ...current.clinica, nombreComercial } } : current,
    );
  }

  async signOut(): Promise<void> {
    // 'local': cierra solo este dispositivo, no la sesión de la misma usuaria en otro equipo.
    await this.supabase.auth.signOut({ scope: 'local' });
    this.context.set(null);
  }

  /**
   * Carga la usuaria y su clínica. Si no hay fila, la usuaria está desactivada (RLS no le deja ver
   * nada) y se cierra la sesión.
   */
  private async loadContext(userId: string): Promise<SignInResult> {
    const { data, error } = await this.supabase
      .from('usuario')
      .select('id, clinica_id, nombre_usuario, nombre, es_propietaria, clinica (id, nombre_comercial)')
      .eq('id', userId)
      .maybeSingle();

    if (error) return 'failed';
    if (!data) {
      await this.signOut();
      return 'inactive';
    }
    this.context.set({
      usuario: {
        id: data.id,
        clinicaId: data.clinica_id,
        nombreUsuario: data.nombre_usuario,
        nombre: data.nombre,
        esPropietaria: data.es_propietaria,
      },
      clinica: { id: data.clinica.id, nombreComercial: data.clinica.nombre_comercial },
    });
    return 'ok';
  }
}
