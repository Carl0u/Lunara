import { boxDe, CHART_WIDTH, facePaths, TOOTH, TOOTH_BOXES } from './geometry';

describe('geometría del odontograma', () => {
  it('dibuja los 52 dientes sin que se encimen dentro de una fila', () => {
    expect(TOOTH_BOXES).toHaveLength(52);
    for (const fila of new Set(TOOTH_BOXES.map((b) => b.fila.fila))) {
      const xs = TOOTH_BOXES.filter((b) => b.fila.fila === fila).map((b) => b.x).sort((a, b) => a - b);
      xs.slice(1).forEach((x, i) => expect(x - xs[i]).toBeGreaterThanOrEqual(TOOTH));
    }
    expect(Math.max(...TOOTH_BOXES.map((b) => b.x + TOOTH))).toBeLessThanOrEqual(CHART_WIDTH);
  });

  it('alinea los temporales debajo de sus permanentes (51 bajo 11, 61 bajo 21)', () => {
    expect(boxDe(51)?.x).toBe(boxDe(11)?.x);
    expect(boxDe(55)?.x).toBe(boxDe(15)?.x);
    expect(boxDe(61)?.x).toBe(boxDe(21)?.x);
    expect(boxDe(85)?.x).toBe(boxDe(45)?.x);
  });

  it('el 18 está a la izquierda del 11 y el 28 a la derecha del 21, como en el Word', () => {
    const x = (d: number) => boxDe(d)?.x ?? 0;
    expect(x(18)).toBeLessThan(x(11));
    expect(x(11)).toBeLessThan(x(21));
    expect(x(21)).toBeLessThan(x(28));
  });

  it('cada diente tiene 5 caras, en cuadro (permanente) o en círculo (temporal)', () => {
    const permanente = facePaths(16, false, 0, 0, 40);
    const temporal = facePaths(55, true, 0, 0, 40);
    expect(permanente).toHaveLength(5);
    expect(temporal).toHaveLength(5);
    expect(permanente.every((f) => !f.path.includes('A'))).toBe(true);
    expect(temporal.every((f) => f.path.includes('A'))).toBe(true);
  });
});
