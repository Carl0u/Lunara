/**
 * Reglas de contraseña de D-047, iguales a las de Supabase Auth
 * (`password_requirements = "lower_upper_letters_digits_symbols"`) y a las de la Edge Function
 * `usuarias` (supabase/functions/usuarias/password.ts). La pantalla las muestra mientras se escribe.
 */
export type PasswordRule = 'length' | 'lower' | 'upper' | 'digit' | 'symbol';

/** Supabase solo cuenta como especiales estos símbolos del teclado inglés (la ñ, ¿ y ¡ no). */
const SYMBOLS = /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/;

export const MIN_PASSWORD_LENGTH = 8;
/** Auth no acepta más de 72 caracteres (límite de bcrypt). */
export const MAX_PASSWORD_LENGTH = 72;

const CHECKS: Record<PasswordRule, (password: string) => boolean> = {
  length: (p) => p.length >= MIN_PASSWORD_LENGTH && p.length <= MAX_PASSWORD_LENGTH,
  lower: (p) => /[a-z]/.test(p),
  upper: (p) => /[A-Z]/.test(p),
  digit: (p) => /[0-9]/.test(p),
  symbol: (p) => SYMBOLS.test(p),
};

export const PASSWORD_RULES = Object.keys(CHECKS) as PasswordRule[];

/** Cada regla con si ya se cumple, en el orden en que se muestran. */
export function checkPassword(password: string): Record<PasswordRule, boolean> {
  return Object.fromEntries(PASSWORD_RULES.map((rule) => [rule, CHECKS[rule](password)])) as Record<
    PasswordRule,
    boolean
  >;
}

export function meetsPasswordRules(password: string): boolean {
  return PASSWORD_RULES.every((rule) => CHECKS[rule](password));
}
