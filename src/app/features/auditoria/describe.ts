import { HISTORIA_TEXTS } from '../historia-clinica/texts';
import { describeConDiente } from '../odontograma/describe';
import type { Marca } from '../odontograma/models';
import type { EntradaAuditoria } from './models';
import { AUDITORIA_TEXTS } from './texts';

const t = AUDITORIA_TEXTS;
const h = HISTORIA_TEXTS;

/** "alergias_detalle" → "alergiasDetalle" */
function camel(columna: string): string {
  return columna.replace(/_([a-z])/g, (_, letra: string) => letra.toUpperCase());
}

/** Nombre visible de una columna de la historia, con las mismas palabras de la pantalla (D-015). */
function etiquetaHistoria(columna: string): string {
  const clave = camel(columna);
  if (clave.endsWith('Detalle')) {
    return `${h.antecedentes.specify} (${etiquetaHistoria(columna.replace(/_detalle$/, ''))})`;
  }
  const etiquetas: Record<string, string> = {
    ...h.fields,
    ...h.antecedentes.labels,
    ...h.examen.labels,
    antecedentesFamiliares: h.antecedentes.familiares,
    examenObservaciones: `${h.examen.observaciones} del examen`,
    placa: h.indicadores.placa,
    calculo: h.indicadores.calculo,
    gingivitis: h.indicadores.gingivitis,
    enfermedadPeriodontal: h.indicadores.enfermedadPeriodontal,
    malaOclusion: h.indicadores.malaOclusion,
    fluorosis: h.indicadores.fluorosis,
    totalDientes: h.indicadores.totalDientes,
  };
  return etiquetas[clave] ?? columna;
}

function campos(entrada: EntradaAuditoria, etiqueta: (columna: string) => string): string {
  return Object.keys(entrada.detalle ?? {})
    .map(etiqueta)
    .join(', ');
}

/** Lo que pasó, en palabras de la clínica: "Cambió la historia clínica: Alergias, Diabetes". */
export function describirEntrada(entrada: EntradaAuditoria): string {
  if (entrada.tabla === 'usuario') return describirUsuaria(entrada);
  const esHistoria = entrada.tabla === 'historia_clinica';
  switch (entrada.accion) {
    case 'crear':
      return esHistoria ? t.acciones.crearHistoria : t.acciones.crearPaciente;
    case 'editar':
      return esHistoria
        ? t.acciones.editarHistoria(campos(entrada, etiquetaHistoria))
        : t.acciones.editarPaciente(campos(entrada, (c) => t.camposPaciente[c] ?? c));
    case 'firmar':
      return t.acciones.firmar;
    case 'marcar':
      return t.acciones.marcar(describeConDiente(marcaDe(entrada)));
    case 'anular':
      return t.acciones.anular(Number(entrada.detalle?.['diente']));
    case 'abrir':
      return t.acciones.abrir;
    default:
      return describirUsuaria(entrada);
  }
}

/** Cambios de usuarias: en detalle va el nombre de la afectada en ese momento. */
function describirUsuaria(entrada: EntradaAuditoria): string {
  const d = entrada.detalle ?? {};
  const nombre = String(d['nombre'] ?? '');
  switch (entrada.accion) {
    case 'crear':
      return t.usuarias.crear(nombre);
    case 'editar':
      return t.usuarias.renombrar(
        String((d['nombre'] as { antes?: unknown } | undefined)?.antes ?? ''),
      );
    case 'restablecer':
      return t.usuarias.restablecer(nombre);
    case 'desactivar':
      return t.usuarias.desactivar(nombre);
    case 'reactivar':
      return t.usuarias.reactivar(nombre);
    case 'cambiar_contrasena':
      return t.usuarias.cambiarContrasena;
    default:
      return t.usuarias.otro;
  }
}

/** La marca tal como la guardó el trigger, con la forma que usa el odontograma para describirla. */
function marcaDe(entrada: EntradaAuditoria): Marca {
  const d = entrada.detalle ?? {};
  return {
    id: entrada.registradoEn,
    diente: Number(d['diente']),
    dienteHasta: d['diente_hasta'] === undefined ? null : Number(d['diente_hasta']),
    cara: (d['cara'] as Marca['cara']) ?? null,
    simbolo: d['simbolo'] as Marca['simbolo'],
    estado: (d['estado'] as Marca['estado']) ?? null,
    anulaA: null,
    registradoEn: entrada.registradoEn,
    autora: entrada.usuaria,
  };
}
