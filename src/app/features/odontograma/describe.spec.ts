import { describeConDiente, describeMarca } from './describe';
import type { Marca } from './models';

function marca(parcial: Partial<Marca> & Pick<Marca, 'diente' | 'simbolo'>): Marca {
  return {
    id: 'm',
    dienteHasta: null,
    cara: null,
    estado: null,
    anulaA: null,
    registradoEn: '2026-10-25T09:00:00Z',
    autora: null,
    ...parcial,
  };
}

describe('textos de las marcas', () => {
  it('los avisos siempre dicen el diente', () => {
    expect(describeConDiente(marca({ diente: 16, simbolo: 'caries', cara: 'oclusal' }))).toBe('Caries en 16 (O)');
    expect(describeConDiente(marca({ diente: 46, simbolo: 'corona', estado: 'por_hacer' }))).toBe(
      'Corona (por hacer) en 46',
    );
  });

  it('el tramo de una prótesis va del número menor al mayor', () => {
    const protesis = marca({ diente: 16, dienteHasta: 14, simbolo: 'protesis_fija', estado: 'por_hacer' });
    expect(describeMarca(protesis)).toBe('Prótesis fija (por hacer) 14–16');
    expect(describeConDiente(protesis)).toBe('Prótesis fija (por hacer) 14–16');
  });
});
