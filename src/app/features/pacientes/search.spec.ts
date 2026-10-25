import { searchTerms } from './search';

describe('searchTerms', () => {
  it('quita acentos y mayúsculas, como la columna de búsqueda de la base', () => {
    expect(searchTerms('  José   PÉREZ ')).toEqual(['jose', 'perez']);
    expect(searchTerms('Ñañez')).toEqual(['nanez']);
  });

  it('quita los comodines y signos que romperían el filtro', () => {
    expect(searchTerms('50%_(prueba),*')).toEqual(['50', 'prueba']);
  });

  it('sin texto no hay palabras', () => {
    expect(searchTerms('   ')).toEqual([]);
  });
});
