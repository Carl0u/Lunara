import type { HorarioAtencion } from './models';

/** Días de la semana, ISO 8601 (1 = lunes … 7 = domingo). */
export const WEEK_DAYS = [1, 2, 3, 4, 5, 6, 7] as const;

/** Horario de D-034: se propone al activar un día que no tenía horario. */
export const DEFAULT_OPENING = '09:00';
export const DEFAULT_CLOSING = '17:30';

const FIRST_OPTION_MINUTES = 6 * 60;
const LAST_OPTION_MINUTES = 22 * 60;
const SLOT_MINUTES = 30;

/** Horas elegibles en pasos de 30 minutos (D-030), de 06:00 a 22:00. */
export const HALF_HOUR_OPTIONS: readonly string[] = Array.from(
  { length: (LAST_OPTION_MINUTES - FIRST_OPTION_MINUTES) / SLOT_MINUTES + 1 },
  (_, i) => formatMinutes(FIRST_OPTION_MINUTES + i * SLOT_MINUTES),
);

function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60).toString().padStart(2, '0');
  const minutes = (total % 60).toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

/** "09:00:00" (Postgres) → "09:00". */
export function toHourMinute(time: string): string {
  return time.slice(0, 5);
}

/** Estado editable de un día en la pantalla. */
export interface DaySchedule {
  readonly diaSemana: number;
  readonly atiende: boolean;
  readonly abre: string;
  readonly cierra: string;
}

export interface PauseSchedule {
  readonly activa: boolean;
  readonly inicio: string;
  readonly fin: string;
}

export type ScheduleError =
  | { readonly kind: 'day-order'; readonly diaSemana: number }
  | { readonly kind: 'pause-order' };

/** Una fila por día de la semana; los días sin horario quedan como "no atiende". */
export function toDaySchedules(horario: readonly HorarioAtencion[]): DaySchedule[] {
  return WEEK_DAYS.map((diaSemana) => {
    const day = horario.find((h) => h.diaSemana === diaSemana);
    return day
      ? { diaSemana, atiende: true, abre: day.abre, cierra: day.cierra }
      : { diaSemana, atiende: false, abre: DEFAULT_OPENING, cierra: DEFAULT_CLOSING };
  });
}

/** Las horas "HH:MM" se comparan bien como texto. */
export function validateSchedule(
  days: readonly DaySchedule[],
  pause: PauseSchedule,
): ScheduleError | null {
  const wrongDay = days.find((day) => day.atiende && day.abre >= day.cierra);
  if (wrongDay) return { kind: 'day-order', diaSemana: wrongDay.diaSemana };
  if (pause.activa && pause.inicio >= pause.fin) return { kind: 'pause-order' };
  return null;
}

/** Solo los días que se atienden se guardan. */
export function toHorario(days: readonly DaySchedule[]): HorarioAtencion[] {
  return days
    .filter((day) => day.atiende)
    .map(({ diaSemana, abre, cierra }) => ({ diaSemana, abre, cierra }));
}
