import { AppError, isAppError, toAppError } from './app-error';

describe('toAppError', () => {
  it('traduce los códigos de Supabase al tipo de error de la app', () => {
    expect(toAppError({ code: '23505', message: 'duplicate key' }).kind).toBe('duplicate');
    expect(toAppError({ code: 'PGRST116', message: '0 rows' }).kind).toBe('not-found');
    expect(toAppError({ code: '42501', message: 'permission denied' }).kind).toBe('failed');
  });

  it('reconoce la falta de conexión', () => {
    expect(toAppError(new TypeError('Failed to fetch')).kind).toBe('offline');
    expect(toAppError({ message: 'Load failed' }).kind).toBe('offline');
  });

  it('deja pasar un AppError tal cual', () => {
    const conflicto = new AppError('conflict');
    expect(toAppError(conflicto)).toBe(conflicto);
  });

  it('guarda el error original para depurar', () => {
    const original = { code: '23505' };
    expect(toAppError(original).cause).toBe(original);
  });
});

describe('isAppError', () => {
  it('compara el tipo', () => {
    expect(isAppError(new AppError('conflict'), 'conflict')).toBe(true);
    expect(isAppError(new AppError('failed'), 'conflict')).toBe(false);
    expect(isAppError(new Error('x'), 'failed')).toBe(false);
  });
});
