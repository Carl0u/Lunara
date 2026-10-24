/**
 * Supabase local (`npx supabase start`). La llave publicable es la fija de desarrollo de la CLI:
 * es pública por diseño y solo sirve con RLS. La service_role nunca va aquí.
 * La configuración del proyecto publicado se agrega en T3.
 */
export const environment = {
  supabaseUrl: 'http://127.0.0.1:54321',
  supabaseAnonKey: 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH',
};
