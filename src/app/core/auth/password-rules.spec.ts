import { checkPassword, meetsPasswordRules } from './password-rules';

describe('reglas de contraseña (D-047)', () => {
  it('pide 8 caracteres o más, mayúscula, minúscula, número y un símbolo', () => {
    expect(meetsPasswordRules('Nueva-Clave-2026')).toBe(true);
    expect(meetsPasswordRules('Mpqr-4827-tvkz')).toBe(true);
    expect(checkPassword('abc')).toEqual({
      length: false,
      lower: true,
      upper: false,
      digit: false,
      symbol: false,
    });
  });

  it('la ñ, ¿ y ¡ no cuentan como especiales, como en Supabase', () => {
    expect(checkPassword('Contraseña2026').symbol).toBe(false);
    expect(checkPassword('¿Clave2026¡').symbol).toBe(false);
    expect(checkPassword('Clave2026.').symbol).toBe(true);
  });

  it('no pasa de 72 caracteres, el límite de Auth', () => {
    expect(meetsPasswordRules(`Aa1-${'x'.repeat(68)}`)).toBe(true);
    expect(meetsPasswordRules(`Aa1-${'x'.repeat(69)}`)).toBe(false);
  });
});
