import { DATE_PIPE_DEFAULT_OPTIONS, registerLocaleData } from '@angular/common';
import localeEsEc from '@angular/common/locales/es-EC';
import {
  DEFAULT_CURRENCY_CODE,
  EnvironmentProviders,
  LOCALE_ID,
  makeEnvironmentProviders,
} from '@angular/core';

export const APP_LOCALE = 'es-EC';
export const APP_CURRENCY = 'USD';
export const APP_DATE_FORMAT = 'dd/MM/yyyy';
/**
 * America/Guayaquil: Ecuador continental está en UTC−5 todo el año (sin horario de verano).
 * DatePipe solo acepta desplazamientos, no nombres IANA.
 */
export const APP_UTC_OFFSET = '-0500';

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
