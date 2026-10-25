import { greetingFor, hourInEcuador } from './greeting';

describe('greetingFor', () => {
  it('saluda según la hora', () => {
    expect(greetingFor(5)).toBe('morning');
    expect(greetingFor(11)).toBe('morning');
    expect(greetingFor(12)).toBe('afternoon');
    expect(greetingFor(18)).toBe('afternoon');
    expect(greetingFor(19)).toBe('evening');
    expect(greetingFor(0)).toBe('evening');
    expect(greetingFor(4)).toBe('evening');
  });
});

describe('hourInEcuador', () => {
  it('usa la hora de Ecuador (UTC−5)', () => {
    expect(hourInEcuador(new Date('2026-10-25T03:30:00Z'))).toBe(22);
    expect(hourInEcuador(new Date('2026-10-25T14:00:00Z'))).toBe(9);
    expect(hourInEcuador(new Date('2026-10-25T05:00:00Z'))).toBe(0);
  });
});
