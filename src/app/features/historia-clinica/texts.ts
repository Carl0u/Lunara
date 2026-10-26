import type { DatosHistoria, EnfermedadPeriodontal } from './models';

/** Textos de la historia clínica: mismos campos y palabras del Word (D-015, dominio-clinico.md). */
export const HISTORIA_TEXTS = {
  title: 'Historia clínica',
  loading: 'Cargando la historia clínica…',
  loadError: 'No se pudo cargar la historia clínica. Revisa tu conexión e inténtalo de nuevo.',
  retry: 'Reintentar',
  /** "Santa Rosa, 25/10/2026" */
  placeAndDate: (ciudad: string | null, fecha: string) => (ciudad ? `${ciudad}, ${fecha}` : fecha),
  sectionsLabel: 'Secciones de la historia',
  sections: {
    antecedentes: 'Antecedentes',
    declaracion: 'Declaración',
    examen: 'Examen',
    odontograma: 'Odontograma',
    indicadores: 'Indicadores',
  },

  patient: {
    title: 'Datos del paciente',
    nombres: 'Nombres y apellidos',
    fechaNacimiento: 'Fecha de nacimiento',
    edad: 'Edad',
    ci: 'C.I.',
    profesion: 'Profesión/actividad',
    celular: 'Celular',
    notSpecified: 'Sin especificar',
  },

  fields: {
    motivoConsulta: 'Motivo de consulta',
    enfermedadActual: 'Enfermedad o problema actual',
    signosVitales: 'Signos vitales',
  } satisfies Partial<Record<keyof DatosHistoria, string>>,

  antecedentes: {
    title: 'Antecedentes personales',
    legend: 'Estimado(a) paciente, este cuestionario tiene el tenor de una "Declaración Jurada"',
    yes: 'Sí',
    no: 'No',
    specify: 'Especifique',
    familiares: 'Antecedentes familiares',
    labels: {
      hipertension: 'Hipertensión arterial',
      diabetes: 'Diabetes',
      epilepsia: 'Epilepsia',
      hepatitis: 'Hepatitis',
      trastornosGastrointestinales: 'Trastornos gastrointestinales',
      problemasCicatrizacion: 'Problemas al cicatrizar heridas',
      vihSida: 'VIH/SIDA',
      embarazada: '¿Está usted embarazada?',
      tratamientoMedico: '¿Está bajo tratamiento médico?',
      enfermedadImportante: '¿Sufre de alguna enfermedad importante?',
      // El Word dice "Alegias" (D-044)
      alergias: 'Alergias',
      enfermedadesCardiacas: 'Enfermedades cardíacas',
    } satisfies Partial<Record<keyof DatosHistoria, string>>,
    /** "Especifique: Alergias" para el lector de pantalla */
    specifyLabel: (antecedente: string) => `Especifique: ${antecedente}`,
  },

  declaracion: {
    title: 'Declaración',
    text:
      'Declaro que he contestado todas las preguntas con honestidad y según mi conocimiento. ' +
      'Asimismo, he sido informado que los datos suministrados quedan reservados en la presente ' +
      'Historia Clínica y amparados en secreto profesional.',
    sign: 'Firmar la declaración',
    signAgain: 'Firmar de nuevo',
    unsigned: 'Todavía no está firmada.',
    signed: (fecha: string, autora: string | null) =>
      autora ? `Firmada el ${fecha}, registrada por ${autora}.` : `Firmada el ${fecha}.`,
    outdated:
      'Los antecedentes cambiaron después de la firma: hay que firmar de nuevo para que la declaración los avale.',
    signatureAlt: 'Firma del paciente',
    saved: 'Declaración firmada.',
    failed: 'No se pudo guardar la firma. Revisa tu conexión e inténtalo de nuevo.',
  },

  examen: {
    title: 'Examen del sistema estomatognático',
    observaciones: 'Observaciones',
    labels: {
      labios: 'Labios',
      mejillas: 'Mejillas',
      maxilarSuperior: 'Maxilar superior',
      maxilarInferior: 'Maxilar inferior',
      lengua: 'Lengua',
      paladar: 'Paladar',
      piso: 'Piso',
      carrillos: 'Carrillos',
      glandulasSalivales: 'Glándulas salivales',
      atm: 'ATM',
      ganglios: 'Ganglios',
    } satisfies Partial<Record<keyof DatosHistoria, string>>,
  },

  indicadores: {
    title: 'Indicadores',
    placa: 'Placa',
    calculo: 'Cálculo',
    gingivitis: 'Gingivitis',
    enfermedadPeriodontal: 'Enfermedad periodontal',
    malaOclusion: 'Mala oclusión',
    fluorosis: 'Fluorosis',
    totalDientes: 'Total de dientes',
    totalDientesError: 'Escribe un número entero de 0 a 52.',
    periodontal: {
      leve: 'Leve',
      moderada: 'Moderada',
      severa: 'Severa',
    } satisfies Record<EnfermedadPeriodontal, string>,
  },

  save: {
    action: 'Guardar',
    saving: 'Guardando…',
    dirty: 'Cambios sin guardar',
    saved: 'Guardado',
    invalid: 'Revisa los campos marcados.',
    failed: 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.',
    offline: 'Sin conexión: no se guardó. Tus cambios siguen aquí; inténtalo de nuevo.',
    conflict:
      'Esta historia se guardó en otro dispositivo después de que la abriste. Recárgala para ver esos cambios; lo que escribiste aquí no se guardará.',
    reload: 'Recargar la historia',
    leaveConfirm: 'Hay cambios sin guardar en la historia clínica. ¿Salir sin guardar?',
  },
} as const;
