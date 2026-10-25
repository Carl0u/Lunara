import { todayIso } from '../../core/regional';
import { ageOn, formatAge } from './age';
import type { Paciente } from './models';
import { PATIENTS_TEXTS } from './texts';

/** "María José Prueba Uno": como en "NOMBRES Y APELLIDOS" del Word. */
export function fullName(paciente: Pick<Paciente, 'nombres' | 'apellidos'>): string {
  return `${paciente.nombres} ${paciente.apellidos}`;
}

/** "Prueba Uno, María José": para listas ordenadas por apellido. */
export function listName(paciente: Pick<Paciente, 'nombres' | 'apellidos'>): string {
  return `${paciente.apellidos}, ${paciente.nombres}`;
}

/** "Cédula 1700000019", "Pasaporte PD1234567" o "Sin documento". */
export function documentLabel(paciente: Pick<Paciente, 'tipoDocumento' | 'numeroDocumento'>): string {
  const tipo = PATIENTS_TEXTS.documentTypes[paciente.tipoDocumento];
  return paciente.numeroDocumento ? `${tipo} ${paciente.numeroDocumento}` : tipo;
}

export function patientAge(paciente: Pick<Paciente, 'fechaNacimiento'>, today = todayIso()): string {
  return formatAge(ageOn(paciente.fechaNacimiento, today));
}
