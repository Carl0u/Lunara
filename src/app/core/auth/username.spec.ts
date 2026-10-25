import { isValidUsername, normalizeUsername, toInternalEmail } from './username';

describe('username', () => {
  it('ignora espacios y mayúsculas, como en el teclado del iPad', () => {
    expect(normalizeUsername('  Principal ')).toBe('principal');
  });

  it('acepta también el correo interno completo (D-053)', () => {
    expect(normalizeUsername(' Suplente@Usuarios.Lunara.Invalid ')).toBe('suplente');
  });

  it('un correo de otro dominio no se convierte en usuario', () => {
    const username = normalizeUsername('suplente@gmail.com');
    expect(username).toBe('suplente@gmail.com');
    expect(isValidUsername(username)).toBe(false);
  });

  it('acepta letras, números, punto, guion y guion bajo (3 a 30)', () => {
    expect(isValidUsername('od.karla_2')).toBe(true);
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidUsername('a'.repeat(31))).toBe(false);
  });

  it('rechaza lo que rompería el correo interno', () => {
    expect(isValidUsername('ana@clinica')).toBe(false);
    expect(isValidUsername('ana maria')).toBe(false);
    expect(isValidUsername('josé')).toBe(false);
  });

  it('arma el correo interno con el dominio reservado', () => {
    expect(toInternalEmail('suplente')).toBe('suplente@usuarios.lunara.invalid');
  });
});
