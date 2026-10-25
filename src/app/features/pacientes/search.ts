/**
 * Palabras de búsqueda en minúsculas y sin acentos, igual que la columna `paciente.busqueda`
 * (app.sin_acentos). Se quitan los comodines y signos que usa PostgREST en los filtros.
 */
export function searchTerms(query: string): string[] {
  return query
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[%_,()*\\]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}
