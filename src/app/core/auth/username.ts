/**
 * Las usuarias entran con un nombre de usuario (D-017). Supabase Auth necesita un correo, así que
 * se arma uno interno con un dominio reservado (.invalid, RFC 2606) al que nunca llega correo.
 */
export const INTERNAL_EMAIL_DOMAIN = 'usuarios.lunara.invalid';

/** El mismo patrón que la restricción de `usuario.nombre_usuario` en la base. */
const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidUsername(username: string): boolean {
  return USERNAME_PATTERN.test(username);
}

export function toInternalEmail(username: string): string {
  return `${username}@${INTERNAL_EMAIL_DOMAIN}`;
}
