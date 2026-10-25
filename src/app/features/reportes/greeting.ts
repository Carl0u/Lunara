import { APP_TIME_ZONE } from '../../core/regional';

export type Greeting = 'morning' | 'afternoon' | 'evening';

/** Hora (0–23) en Ecuador, sin importar la zona horaria del dispositivo. */
export function hourInEcuador(now: Date = new Date()): number {
  const hour = new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIME_ZONE,
    hour: 'numeric',
    hourCycle: 'h23',
  }).format(now);
  return Number(hour);
}

/** Buenos días de 5:00 a 11:59, buenas tardes hasta las 18:59 y buenas noches el resto. */
export function greetingFor(hour: number): Greeting {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 19) return 'afternoon';
  return 'evening';
}
