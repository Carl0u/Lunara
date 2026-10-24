export const LAYOUT_TEXTS = {
  appName: 'Lunara',
  demoNotice: 'Datos de prueba, no ingresar pacientes reales',
  mainNavLabel: 'Navegación principal',
  nav: {
    home: 'Inicio',
    agenda: 'Agenda',
    patients: 'Pacientes',
  },
  headings: {
    dailyDashboard: 'Panel del día',
    agenda: 'Agenda',
    patients: 'Pacientes',
  },
} as const;

/** Título de la pestaña del navegador: "Agenda · Lunara". */
export function pageTitle(section: string): string {
  return `${section} · ${LAYOUT_TEXTS.appName}`;
}
