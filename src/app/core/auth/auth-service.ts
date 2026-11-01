import { computed, inject, Injectable, signal } from '@angular/core';
import { isAuthApiError } from '@supabase/supabase-js';
import { SUPABASE } from '../supabase';
import { isValidUsername, normalizeUsername, toInternalEmail } from './username';
import type { PendingPasswordChange, SessionContext } from './usuario';

export type SignInResult =
  'ok' | 'must-change-password' | 'invalid-credentials' | 'unconfirmed' | 'inactive' | 'failed';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly supabase = inject(SUPABASE);
  private readonly context = signal<SessionContext | null>(null);
  private readonly pending = signal<PendingPasswordChange | null>(null);

  /** Usuaria y clínica de la sesión; null si nadie ingresó. */
  readonly session = this.context.asReadonly();
  readonly isSignedIn = computed(() => this.context() !== null);
  /** Entró con una contraseña temporal: solo puede cambiarla (la base no le muestra datos). */
  readonly pendingPasswordChange = this.pending.asReadonly();

  /** Recupera la sesión guardada al abrir la app (D-040). Se llama una vez al arrancar. */
  async restore(): Promise<void> {
    this.supabase.auth.onAuthStateChange((event) => {
      // Sin llamadas a Supabase aquí: supabase-js se bloquea si se espera otra llamada en este callback.
      if (event === 'SIGNED_OUT') this.clear();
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

  /**
   * Vuelve a entrar con la contraseña recién cambiada: al cambiarla, Auth cierra todas las sesiones de
   * la usuaria, también la de este dispositivo.
   */
  async signInAgain(password: string): Promise<SignInResult> {
    const username = this.context()?.usuario.nombreUsuario ?? this.pending()?.nombreUsuario ?? null;
    return username ? this.signIn(username, password) : 'failed';
  }

  /** Refleja en el encabezado un cambio de nombre hecho en Configuración. */
  updateClinicName(nombreComercial: string): void {
    this.context.update((current) =>
      current ? { ...current, clinica: { ...current.clinica, nombreComercial } } : current,
    );
  }

  /** Refleja en el encabezado el nombre nuevo de la usuaria (Mi cuenta). */
  updateUserName(nombre: string): void {
    this.context.update((current) =>
      current ? { ...current, usuario: { ...current.usuario, nombre } } : current,
    );
  }

  async signOut(): Promise<void> {
    // 'local': cierra solo este dispositivo, no la sesión de la misma usuaria en otro equipo.
    await this.supabase.auth.signOut({ scope: 'local' });
    this.clear();
  }

  private clear(): void {
    this.context.set(null);
    this.pending.set(null);
  }

  /**
   * Carga la usuaria y su clínica. Cada usuaria siempre ve su propia fila: si está desactivada se
   * cierra la sesión; si tiene una contraseña temporal, solo puede cambiarla.
   */
  private async loadContext(userId: string): Promise<SignInResult> {
    const { data, error } = await this.supabase
      .from('usuario')
      .select(
        'id, clinica_id, nombre_usuario, nombre, es_propietaria, activo, debe_cambiar_contrasena, clinica (id, nombre_comercial)',
      )
      .eq('id', userId)
      .maybeSingle();

    if (error) return 'failed';
    if (!data?.activo) {
      await this.signOut();
      return 'inactive';
    }
    if (data.debe_cambiar_contrasena) {
      this.context.set(null);
      this.pending.set({ nombreUsuario: data.nombre_usuario, nombre: data.nombre });
      return 'must-change-password';
    }
    this.pending.set(null);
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
