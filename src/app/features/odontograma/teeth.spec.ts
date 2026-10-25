import { dientesEntre, esAnterior, FILAS, filaDe, inicialCara, posicionCara } from './teeth';

describe('dientes del odontograma (FDI)', () => {
  it('tiene 32 permanentes y 20 temporales, con el 82 corregido y sin el 83 repetido (D-037)', () => {
    const todos = FILAS.flatMap((f) => [...f.izquierda, ...f.derecha]);
    expect(todos.filter((d) => d < 50)).toHaveLength(32);
    expect(todos.filter((d) => d > 50)).toHaveLength(20);
    expect(new Set(todos).size).toBe(52);
    expect(todos).toContain(82);
    expect(todos.filter((d) => d === 83)).toHaveLength(1);
  });

  it('ubica cada diente en su fila', () => {
    expect(filaDe(18)?.fila).toBe('permanente_superior');
    expect(filaDe(65)?.fila).toBe('temporal_superior');
    expect(filaDe(82)?.fila).toBe('temporal_inferior');
    expect(filaDe(38)?.fila).toBe('permanente_inferior');
    expect(filaDe(19)).toBeNull();
  });

  it('vestibular hacia afuera: arriba en los superiores y abajo en los inferiores', () => {
    expect(posicionCara(16, 'vestibular')).toBe('arriba');
    expect(posicionCara(16, 'lingual')).toBe('abajo');
    expect(posicionCara(46, 'vestibular')).toBe('abajo');
    expect(posicionCara(46, 'lingual')).toBe('arriba');
  });

  it('mesial siempre hacia la línea media', () => {
    expect(posicionCara(16, 'mesial')).toBe('derecha');
    expect(posicionCara(26, 'mesial')).toBe('izquierda');
    expect(posicionCara(36, 'mesial')).toBe('izquierda');
    expect(posicionCara(46, 'mesial')).toBe('derecha');
    expect(posicionCara(55, 'distal')).toBe('izquierda');
    expect(posicionCara(75, 'distal')).toBe('derecha');
  });

  it('nombra la cara como en la clínica: P en superiores, L en inferiores, I en anteriores', () => {
    expect(inicialCara(16, 'lingual')).toBe('P');
    expect(inicialCara(46, 'lingual')).toBe('L');
    expect(inicialCara(11, 'oclusal')).toBe('I');
    expect(inicialCara(16, 'oclusal')).toBe('O');
    expect(esAnterior(53)).toBe(true);
  });

  it('una prótesis abarca los dientes entre los pilares, cruzando la línea media si hace falta', () => {
    expect(dientesEntre(14, 16)).toEqual([16, 15, 14]);
    expect(dientesEntre(12, 22)).toEqual([12, 11, 21, 22]);
    expect(dientesEntre(16, 46)).toEqual([]);
  });
});
