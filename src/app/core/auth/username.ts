/**
 * Las usuarias entran con un nombre de usuario (D-017). Supabase Auth necesita un correo, así que
 * se arma uno interno con un dominio reservado (.invalid, RFC 2606) al que nunca llega correo.
 */
export const INTERNAL_EMAIL_DOMAIN = 'usuarios.lunara.invalid';

/** El mismo patrón que la restricción de `usuario.nombre_usuario` en la base. */
const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;

const INTERNAL_EMAIL_SUFFIX = `@${INTERNAL_EMAIL_DOMAIN}`;

/** Acepta "suplente" o el correo interno completo "suplente@usuarios.lunara.invalid" (D-053). */
export function normalizeUsername(raw: string): string {
  const value = raw.trim().toLowerCase();
  return value.endsWith(INTERNAL_EMAIL_SUFFIX)
    ? value.slice(0, -INTERNAL_EMAIL_SUFFIX.length)
    : value;
}

export function isValidUsername(username: string): boolean {
  return USERNAME_PATTERN.test(username);
}

export function toInternalEmail(username: string): string {
  return `${username}${INTERNAL_EMAIL_SUFFIX}`;
}
