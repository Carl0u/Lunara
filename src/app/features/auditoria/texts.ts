export const AUDITORIA_TEXTS = {
  heading: 'Registro de actividad',
  intro:
    'Quién registró, cambió, firmó o abrió cada ficha, y quién creó o cambió cada usuaria, con su fecha y hora. Nadie puede editarlo ni borrarlo.',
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

  /** Cambios de usuarias (Configuración → Usuarias y Mi cuenta) */
  usuarias: {
    crear: (nombre: string) => `Creó la usuaria ${nombre}`,
    renombrar: (antes: string) => `Cambió su nombre (antes «${antes}»)`,
    restablecer: (nombre: string) => `Restableció la contraseña de ${nombre}`,
    desactivar: (nombre: string) => `Desactivó a ${nombre}`,
    reactivar: (nombre: string) => `Reactivó a ${nombre}`,
    cambiarContrasena: 'Cambió su contraseña',
    otro: 'Cambió una usuaria',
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
