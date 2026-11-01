import type { UsuariasRechazo } from './models';

/** Errores comunes de la Edge Function `usuarias`. */
const ERRORS = {
  offline: 'Sin conexión. Revisa tu conexión e inténtalo de nuevo.',
  failed: 'No se pudo guardar el cambio. Inténtalo de nuevo.',
  notFound: 'Esa usuaria ya no existe. Recarga la lista.',
  usernameTaken: 'Ya existe una usuaria con ese usuario. Elige otro.',
  rejected: {
    unauthorized: 'Tu sesión no permite este cambio. Vuelve a ingresar.',
    'invalid-request': 'Revisa los datos e inténtalo de nuevo.',
    'own-account': 'Tu propia cuenta se cambia en Mi cuenta.',
    owner: 'La cuenta de la propietaria no se puede desactivar.',
    'wrong-password': 'La contraseña actual no es correcta.',
    'same-password': 'La contraseña nueva debe ser distinta de la actual.',
    'weak-password': 'La contraseña nueva no cumple todas las reglas.',
  } satisfies Record<UsuariasRechazo, string>,
} as const;

export const USUARIAS_TEXTS = {
  heading: 'Usuarias',
  intro:
    'Cada odontóloga entra con su propio usuario y contraseña, y las dos tienen los mismos permisos.',
  back: 'Configuración',
  loading: 'Cargando las usuarias…',
  loadError: 'No se pudo cargar la lista. Revisa tu conexión e inténtalo de nuevo.',
  retry: 'Reintentar',
  listLabel: 'Usuarias de la clínica',
  username: (usuario: string) => `Usuario: ${usuario}`,
  badges: {
    owner: 'Propietaria',
    you: 'Tú',
    inactive: 'Desactivada',
    mustChange: 'Aún no elige su contraseña',
  },
  actions: {
    add: 'Nueva usuaria',
    reset: 'Restablecer contraseña',
    deactivate: 'Desactivar',
    reactivate: 'Reactivar',
    cancel: 'Cancelar',
    working: 'Guardando…',
    ownAccount: 'Mi cuenta',
  },
  confirm: {
    reset: (nombre: string) => `¿Restablecer la contraseña de ${nombre}?`,
    resetDetail:
      'Se cerrarán sus sesiones abiertas y tendrá que entrar con una contraseña temporal nueva.',
    deactivate: (nombre: string) => `¿Desactivar a ${nombre}?`,
    deactivateDetail:
      'No podrá entrar ni ver datos. Su nombre se mantiene en las historias y en el registro de actividad. Se puede reactivar cuando quieras.',
  },
  done: {
    deactivated: (nombre: string) => `${nombre} quedó desactivada.`,
    reactivated: (nombre: string) => `${nombre} puede volver a entrar.`,
  },

  form: {
    title: 'Nueva usuaria',
    name: 'Nombre',
    nameHint: 'Como aparecerá en las historias, por ejemplo «Od. Ana Pérez».',
    username: 'Usuario',
    usernameHint:
      'Con el que entrará. De 3 a 30 letras minúsculas, números, punto, guion o guion bajo; sin espacios ni tildes. No se puede cambiar después.',
    submit: 'Crear usuaria',
    submitting: 'Creando…',
    nameRequired: 'Escribe el nombre.',
    nameTooLong: 'El nombre no puede pasar de 80 caracteres.',
    usernameInvalid:
      'El usuario debe tener de 3 a 30 letras minúsculas, números, punto (.), guion (-) o guion bajo (_), sin espacios ni tildes.',
  },

  temporary: {
    title: (nombre: string) => `Contraseña temporal de ${nombre}`,
    detail:
      'Dísela en persona. Solo se muestra esta vez: cuando entre con ella, tendrá que elegir su propia contraseña.',
    username: 'Usuario',
    password: 'Contraseña temporal',
    copy: 'Copiar contraseña',
    copied: 'Copiada',
    done: 'Listo',
  },

  /** Tarjeta en Configuración */
  settingsCard: {
    title: 'Usuarias',
    description: 'Crear usuarias, restablecer contraseñas y desactivar cuentas.',
    action: 'Ver usuarias',
  },

  errors: ERRORS,
} as const;

/** Cambio obligatorio al entrar con una contraseña temporal. */
export const CAMBIO_TEXTS = {
  title: 'Elige tu contraseña',
  heading: 'Elige tu contraseña',
  intro: (nombre: string) =>
    `Hola, ${nombre}. Entraste con una contraseña temporal: elige una propia para seguir. Solo tú la sabrás.`,
  submit: 'Guardar y entrar',
  submitting: 'Guardando…',
  signOut: 'Cerrar sesión',
  incomplete: 'La contraseña nueva no cumple todas las reglas.',
  sameAsTemporary: 'La contraseña nueva no puede ser la temporal.',
  expired: 'Tu sesión venció. Vuelve a ingresar con la contraseña temporal.',
  errors: ERRORS,
} as const;

export const CUENTA_TEXTS = {
  title: 'Mi cuenta',
  heading: 'Mi cuenta',
  username: (usuario: string) => `Tu usuario es «${usuario}». No se puede cambiar.`,
  name: {
    title: 'Tu nombre',
    label: 'Nombre',
    hint: 'Como aparece en las historias y en el registro de actividad.',
    save: 'Guardar nombre',
    saving: 'Guardando…',
    saved: 'Nombre guardado.',
    required: USUARIAS_TEXTS.form.nameRequired,
    tooLong: USUARIAS_TEXTS.form.nameTooLong,
  },
  password: {
    title: 'Contraseña',
    current: 'Contraseña actual',
    currentRequired: 'Escribe tu contraseña actual.',
    submit: 'Cambiar contraseña',
    submitting: 'Cambiando…',
    changed: 'Contraseña cambiada. Se cerró tu sesión en los demás equipos.',
    incomplete: 'La contraseña nueva no cumple todas las reglas.',
  },
  errors: ERRORS,
} as const;
