export const DAILY_PANEL_TEXTS = {
  greetings: {
    morning: 'Buenos días',
    afternoon: 'Buenas tardes',
    evening: 'Buenas noches',
  },
  greeting: (saludo: string, nombre: string) => `${saludo}, ${nombre}`,
  shortcutsLabel: 'Accesos rápidos',
  shortcuts: {
    search: {
      title: 'Buscar paciente',
      description: 'Por nombre, apellido, cédula o celular.',
    },
    create: {
      title: 'Nuevo paciente',
      description: 'Registra sus datos y abre su historia clínica.',
    },
  },
  agendaPending: 'Las citas de hoy aparecerán aquí cuando esté lista la agenda.',
} as const;
