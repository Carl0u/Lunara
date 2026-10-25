const CEDULA_FORMAT = /^\d{10}$/;
const COEFFICIENTS = [2, 1, 2, 1, 2, 1, 2, 1, 2];
/** 30: ecuatorianos registrados en el exterior. */
const FOREIGN_PROVINCE = 30;
const LAST_PROVINCE = 24;

/** 10 dígitos: lo único que exige la base para una cédula. */
export function isCedulaFormat(value: string): boolean {
  return CEDULA_FORMAT.test(value);
}

/**
 * Dígito verificador de la cédula ecuatoriana (D-042: si no cuadra, solo se avisa).
 * Algoritmo público de módulo 10 (provincia 01-24 o 30, tercer dígito 0-5 para personas
 * naturales); no se verificó contra documentación oficial del Registro Civil.
 */
export function isValidCedula(value: string): boolean {
  if (!isCedulaFormat(value)) return false;

  const digits = [...value].map(Number);
  const province = digits[0] * 10 + digits[1];
  if (province < 1 || (province > LAST_PROVINCE && province !== FOREIGN_PROVINCE)) return false;
  if (digits[2] > 5) return false;

  const sum = COEFFICIENTS.reduce((total, coefficient, i) => {
    const product = digits[i] * coefficient;
    return total + (product > 9 ? product - 9 : product);
  }, 0);
  return (10 - (sum % 10)) % 10 === digits[9];
}
