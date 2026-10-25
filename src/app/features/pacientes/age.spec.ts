import { ageOn, formatAge } from './age';

describe('edad', () => {
  it('cuenta los años cumplidos', () => {
    expect(ageOn('1990-05-15', '2026-10-24')).toEqual({ years: 36, months: 437 });
    expect(formatAge(ageOn('1990-05-15', '2026-10-24'))).toBe('36 años');
  });

  it('el día del cumpleaños ya cumple; el día anterior todavía no', () => {
    expect(ageOn('1990-10-24', '2026-10-24').years).toBe(36);
    expect(ageOn('1990-10-25', '2026-10-24').years).toBe(35);
  });

  it('quien nació un 29 de febrero cumple el 1 de marzo en años no bisiestos', () => {
    expect(ageOn('2020-02-29', '2021-02-28').years).toBe(0);
    expect(ageOn('2020-02-29', '2021-03-01').years).toBe(1);
    expect(ageOn('2020-02-29', '2024-02-29').years).toBe(4);
  });

  it('a los menores de 1 año los muestra en meses', () => {
    expect(formatAge(ageOn('2026-02-24', '2026-10-24'))).toBe('8 meses');
    expect(formatAge(ageOn('2026-09-24', '2026-10-24'))).toBe('1 mes');
    expect(formatAge(ageOn('2026-10-10', '2026-10-24'))).toBe('0 meses');
  });

  it('usa singular para 1 año', () => {
    expect(formatAge(ageOn('2025-10-24', '2026-10-24'))).toBe('1 año');
  });
});
