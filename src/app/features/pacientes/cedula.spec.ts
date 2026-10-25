import { isCedulaFormat, isValidCedula } from './cedula';

// Cédulas inventadas para las pruebas (pasan el dígito verificador, no son de personas reales).
describe('cédula (D-042)', () => {
  it('acepta cédulas con el dígito verificador correcto', () => {
    expect(isValidCedula('1700000019')).toBe(true);
    expect(isValidCedula('0900000027')).toBe(true);
    expect(isValidCedula('0700000037')).toBe(true);
  });

  it('rechaza un dígito verificador que no cuadra (un dígito mal escrito)', () => {
    expect(isValidCedula('1700000018')).toBe(false);
    expect(isValidCedula('1700000091')).toBe(false);
  });

  it('rechaza provincias que no existen y acepta la 30 (ecuatorianos en el exterior)', () => {
    expect(isValidCedula('0000000000')).toBe(false);
    expect(isValidCedula('2500000004')).toBe(false);
    // 30 + 0000000 → verificador 4
    expect(isValidCedula('3000000004')).toBe(true);
  });

  it('rechaza un tercer dígito de 6 o más (no es persona natural)', () => {
    expect(isValidCedula('1760000013')).toBe(false);
  });

  it('el formato solo pide 10 dígitos', () => {
    expect(isCedulaFormat('1700000018')).toBe(true);
    expect(isCedulaFormat('170000001')).toBe(false);
    expect(isCedulaFormat('17000000a9')).toBe(false);
    expect(isValidCedula('170000001')).toBe(false);
  });
});
