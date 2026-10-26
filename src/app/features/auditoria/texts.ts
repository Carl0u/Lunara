export const AUDITORIA_TEXTS = {
  heading: 'Registro de actividad',
  intro:
    'Quién registró, cambió, firmó o abrió cada ficha, y cuándo. Nadie puede editarlo ni borrarlo.',
  back: 'Configuración',
  searchLabel: 'Buscar paciente',
  searchPlaceholder: 'Nombre, apellido, cédula o celular',
  loading: 'Cargando el registro…',
  loadError: 'No se pudo cargar el registro. Revisa tu conexión e inténtalo de nuevo.',
  retry: 'Reintentar',
  empty: 'Todavía no hay actividad registrada.',
  noResults: (query: string) => `No hay actividad de pacientes que coincidan con «${query}».`,
  more: 'Ver más',
  loadingMore: 'Cargando…',
  today: 'Hoy',
  yesterday: 'Ayer',
  /** Lo hecho desde el panel de Supabase, sin sesión de la app */
  system: 'Panel de Supabase',
  historyNumber: (numero: number) => `N° ${numero}`,

  /** Tarjeta en Configuración */
  settingsCard: {
    title: 'Registro de actividad',
    description: 'Quién registró, cambió, firmó o abrió cada ficha.',
    action: 'Ver el registro',
  },

  acciones: {
    crearPaciente: 'Registró al paciente',
    crearHistoria: 'Creó la historia clínica',
    editarPaciente: (campos: string) => `Cambió los datos del paciente: ${campos}`,
    editarHistoria: (campos: string) => `Cambió la historia clínica: ${campos}`,
    firmar: 'El paciente firmó la declaración',
    marcar: (marca: string) => `Marcó en el odontograma: ${marca}`,
    anular: (diente: number) => `Anuló una marca del odontograma en el ${diente}`,
    abrir: 'Abrió la ficha',
  },

  /** Nombre visible de cada columna de `paciente` que se puede cambiar */
  camposPaciente: {
    nombres: 'nombres',
    apellidos: 'apellidos',
    tipo_documento: 'tipo de documento',
    numero_documento: 'documento',
    fecha_nacimiento: 'fecha de nacimiento',
    profesion: 'profesión',
    celular: 'celular',
    correo: 'correo',
    canal_llegada: 'canal de llegada',
    activo: 'activo',
  } as Readonly<Record<string, string>>,
} as const;
