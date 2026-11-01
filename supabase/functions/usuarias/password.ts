// Reglas de contraseña de D-047, iguales a las de Supabase Auth (`lower_upper_letters_digits_symbols`)
// y a src/app/core/auth/password-rules.ts. Supabase solo cuenta como especiales estos símbolos del
// teclado inglés: la ñ, ¿ y ¡ no cuentan.
const SYMBOLS = /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/;

/** Auth no acepta más de 72 caracteres (límite de bcrypt). */
export const MAX_PASSWORD_LENGTH = 72;

export function meetsRules(password: string): boolean {
  return (
    password.length >= 8 &&
    password.length <= MAX_PASSWORD_LENGTH &&
    /[a-z]/.test(password) &&
    /[A-Z]/.test(password) &&
    /[0-9]/.test(password) &&
    SYMBOLS.test(password)
  );
}

// Sin letras ni números que se confundan al dictarla (i, l, o, 0, 1)
const LOWERCASE = 'abcdefghjkmnpqrstuvwxyz';
const DIGITS = '23456789';

function random(alphabet: string, count: number): string {
  const values = crypto.getRandomValues(new Uint32Array(count));
  return Array.from(values, (v) => alphabet[v % alphabet.length]).join('');
}

/** Contraseña temporal fácil de dictar que cumple D-047, por ejemplo «Mpqr-4827-tvkz». */
export function temporaryPassword(): string {
  const first = random(LOWERCASE, 4);
  return `${first[0].toUpperCase()}${first.slice(1)}-${random(DIGITS, 4)}-${random(LOWERCASE, 4)}`;
}
