import {
  HALF_HOUR_OPTIONS,
  toDaySchedules,
  toHorario,
  toHourMinute,
  validateSchedule,
  type DaySchedule,
} from './schedule';

const NO_PAUSE = { activa: false, inicio: '12:00', fin: '13:00' };

describe('horario de atención', () => {
  it('ofrece horas en pasos de 30 minutos, de 06:00 a 22:00 (D-030)', () => {
    expect(HALF_HOUR_OPTIONS[0]).toBe('06:00');
    expect(HALF_HOUR_OPTIONS[1]).toBe('06:30');
    expect(HALF_HOUR_OPTIONS.at(-1)).toBe('22:00');
    expect(HALF_HOUR_OPTIONS).toHaveLength(33);
    expect(HALF_HOUR_OPTIONS).toContain('17:30');
  });

  it('recorta los segundos que devuelve Postgres', () => {
    expect(toHourMinute('09:30:00')).toBe('09:30');
  });

  it('arma los 7 días; el que no tiene horario queda como "no atiende"', () => {
    const days = toDaySchedules([{ diaSemana: 1, abre: '09:00', cierra: '17:30' }]);
    expect(days).toHaveLength(7);
    expect(days[0]).toEqual({ diaSemana: 1, atiende: true, abre: '09:00', cierra: '17:30' });
    expect(days[6]).toEqual({ diaSemana: 7, atiende: false, abre: '09:00', cierra: '17:30' });
  });

  it('solo guarda los días que se atienden', () => {
    const days: DaySchedule[] = [
      { diaSemana: 1, atiende: true, abre: '09:00', cierra: '12:00' },
      { diaSemana: 7, atiende: false, abre: '09:00', cierra: '17:30' },
    ];
    expect(toHorario(days)).toEqual([{ diaSemana: 1, abre: '09:00', cierra: '12:00' }]);
  });

  it('rechaza un día que abre a la misma hora o después de cerrar', () => {
    const days: DaySchedule[] = [
      { diaSemana: 2, atiende: true, abre: '17:00', cierra: '09:00' },
    ];
    expect(validateSchedule(days, NO_PAUSE)).toEqual({ kind: 'day-order', diaSemana: 2 });
    expect(
      validateSchedule([{ diaSemana: 3, atiende: true, abre: '10:00', cierra: '10:00' }], NO_PAUSE),
    ).toEqual({ kind: 'day-order', diaSemana: 3 });
  });

  it('no revisa los días que no se atienden', () => {
    const days: DaySchedule[] = [{ diaSemana: 7, atiende: false, abre: '17:00', cierra: '09:00' }];
    expect(validateSchedule(days, NO_PAUSE)).toBeNull();
  });

  it('rechaza una pausa que termina antes de empezar, solo si está activa', () => {
    const days: DaySchedule[] = [{ diaSemana: 1, atiende: true, abre: '09:00', cierra: '17:30' }];
    expect(validateSchedule(days, { activa: true, inicio: '13:00', fin: '12:00' })).toEqual({
      kind: 'pause-order',
    });
    expect(validateSchedule(days, { activa: false, inicio: '13:00', fin: '12:00' })).toBeNull();
  });
});
