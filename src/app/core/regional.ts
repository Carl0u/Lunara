import { DATE_PIPE_DEFAULT_OPTIONS, registerLocaleData } from '@angular/common';
import localeEsEc from '@angular/common/locales/es-EC';
import {
  DEFAULT_CURRENCY_CODE,
  EnvironmentProviders,
  LOCALE_ID,
  makeEnvironmentProviders,
} from '@angular/core';

export const APP_LOCALE = 'es-EC';
export const APP_TIME_ZONE = 'America/Guayaquil';
export const APP_CURRENCY = 'USD';
export const APP_DATE_FORMAT = 'dd/MM/yyyy';
/**
 * America/Guayaquil: Ecuador continental está en UTC−5 todo el año (sin horario de verano).
 * DatePipe solo acepta desplazamientos, no nombres IANA.
 */
export const APP_UTC_OFFSET = '-0500';

/** Fecha de hoy en Ecuador como "AAAA-MM-DD" (el formato de las fechas de la base). */
export function todayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/**
 * "2026-10-25" → "25/10/2026". Para fechas sin hora (nacimiento, apertura de la historia): un
 * DatePipe las leería como medianoche UTC y en Ecuador mostraría el día anterior.
 */
export function formatIsoDate(iso: string): string {
  const [anio, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${anio}`;
}

/** Español de Ecuador, USD, dd/mm/aaaa y hora de Ecuador en todos los pipes (RNF-13). */
export function provideRegionalSettings(): EnvironmentProviders {
  registerLocaleData(localeEsEc);
  return makeEnvironmentProviders([
    { provide: LOCALE_ID, useValue: APP_LOCALE },
    { provide: DEFAULT_CURRENCY_CODE, useValue: APP_CURRENCY },
    {
      provide: DATE_PIPE_DEFAULT_OPTIONS,
      useValue: { dateFormat: APP_DATE_FORMAT, timezone: APP_UTC_OFFSET },
    },
  ]);
}
