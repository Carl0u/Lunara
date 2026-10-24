import { InjectionToken } from '@angular/core';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { environment } from '../../environments/environment';
import type { Database } from './database.types';

export type LunaraSupabaseClient = SupabaseClient<Database>;

/** Cliente de Supabase con la llave pública (anon). La service_role nunca llega al navegador. */
export const SUPABASE = new InjectionToken<LunaraSupabaseClient>('SUPABASE', {
  providedIn: 'root',
  factory: () =>
    createClient<Database>(environment.supabaseUrl, environment.supabaseAnonKey, {
      auth: {
        // D-040: la sesión sigue abierta al cerrar la app. En el navegador solo queda el token.
        persistSession: true,
        autoRefreshToken: true,
        storageKey: 'lunara-sesion',
      },
    }),
});
