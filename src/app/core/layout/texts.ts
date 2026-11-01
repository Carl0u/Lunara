export const LAYOUT_TEXTS = {
  appName: 'Lunara',
  mainNavLabel: 'Navegación principal',
  signOut: 'Cerrar sesión',
  /** Nombre de la usuaria en el encabezado: lleva a Mi cuenta */
  myAccount: (nombre: string) => `${nombre}, Mi cuenta`,
  nav: {
    home: 'Inicio',
    agenda: 'Agenda',
    patients: 'Pacientes',
    settings: 'Configuración',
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
