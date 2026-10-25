import { colorDe, marcasVigentes } from './marks';
import type { RegistroOdontograma } from './models';

let reloj = 0;
function registro(parcial: Partial<RegistroOdontograma> & Pick<RegistroOdontograma, 'id' | 'diente'>): RegistroOdontograma {
  reloj += 1;
  return {
    dienteHasta: null,
    cara: null,
    simbolo: null,
    estado: null,
    anulaA: null,
    registradoEn: new Date(Date.UTC(2026, 9, 24, 9, 0, reloj)).toISOString(),
    autora: 'Od. Prueba',
    ...parcial,
  };
}

describe('marcas vigentes del odontograma (D-046)', () => {
  it('en una misma cara gana la última marca: la obturación reemplaza a la caries', () => {
    const vigentes = marcasVigentes([
      registro({ id: 'a', diente: 16, cara: 'oclusal', simbolo: 'caries' }),
      registro({ id: 'b', diente: 16, cara: 'oclusal', simbolo: 'obturado' }),
      registro({ id: 'c', diente: 16, cara: 'mesial', simbolo: 'caries' }),
    ]);
    expect(vigentes.map((m) => m.id).sort()).toEqual(['b', 'c']);
  });

  it('endodoncia y corona conviven en el mismo diente', () => {
    const vigentes = marcasVigentes([
      registro({ id: 'a', diente: 46, simbolo: 'endodoncia', estado: 'realizado' }),
      registro({ id: 'b', diente: 46, simbolo: 'corona', estado: 'por_hacer' }),
    ]);
    expect(vigentes).toHaveLength(2);
  });

  it('la corona pasa de rojo a azul con un registro nuevo', () => {
    const vigentes = marcasVigentes([
      registro({ id: 'a', diente: 46, simbolo: 'corona', estado: 'por_hacer' }),
      registro({ id: 'b', diente: 46, simbolo: 'corona', estado: 'realizado' }),
    ]);
    expect(vigentes.map((m) => m.id)).toEqual(['b']);
    expect(colorDe('corona', vigentes[0].estado)).toBe('azul');
  });

  it('las marcas de ausencia se reemplazan entre sí (X roja → X azul)', () => {
    const vigentes = marcasVigentes([
      registro({ id: 'a', diente: 36, simbolo: 'extraccion_indicada' }),
      registro({ id: 'b', diente: 36, simbolo: 'perdida_caries' }),
    ]);
    expect(vigentes.map((m) => m.id)).toEqual(['b']);
  });

  it('una marca anulada desaparece y vuelve a verse la anterior', () => {
    const vigentes = marcasVigentes([
      registro({ id: 'a', diente: 16, cara: 'oclusal', simbolo: 'caries' }),
      registro({ id: 'b', diente: 16, cara: 'oclusal', simbolo: 'obturado' }),
      registro({ id: 'x', diente: 16, anulaA: 'b' }),
    ]);
    expect(vigentes.map((m) => m.id)).toEqual(['a']);
  });

  it('cada prótesis vale por su tramo, sin importar el orden de los pilares', () => {
    const vigentes = marcasVigentes([
      registro({ id: 'a', diente: 14, dienteHasta: 16, simbolo: 'protesis_fija', estado: 'por_hacer' }),
      registro({ id: 'b', diente: 16, dienteHasta: 14, simbolo: 'protesis_fija', estado: 'realizado' }),
      registro({ id: 'c', diente: 34, dienteHasta: 36, simbolo: 'protesis_fija', estado: 'por_hacer' }),
    ]);
    expect(vigentes.map((m) => m.id).sort()).toEqual(['b', 'c']);
  });

  it('colores de la leyenda: rojo por hacer, azul realizado', () => {
    expect(colorDe('caries', null)).toBe('rojo');
    expect(colorDe('obturado', null)).toBe('azul');
    expect(colorDe('sellante_necesario', null)).toBe('rojo');
    expect(colorDe('perdida_caries', null)).toBe('azul');
    expect(colorDe('perdida_otra_causa', null)).toBe('rojo');
    expect(colorDe('endodoncia', 'por_hacer')).toBe('rojo');
    expect(colorDe('protesis_total', 'realizado')).toBe('azul');
  });
});
