import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { ToggleSwitch } from '../../shared/toggle-switch/toggle-switch';
import { ClinicSettingsService } from './clinic-settings-service';
import type { HorarioAtencion } from './models';
import {
  DEFAULT_CLOSING,
  DEFAULT_OPENING,
  HALF_HOUR_OPTIONS,
  toDaySchedules,
  toHorario,
  validateSchedule,
  type DaySchedule,
  type PauseSchedule,
  type ScheduleError,
} from './schedule';
import { SETTINGS_TEXTS } from './texts';

/** Pausa de D-034: se propone al activarla si no había una. */
const DEFAULT_PAUSE = { inicio: '12:00', fin: '13:00' };

/** Horario de atención semanal y pausa de almuerzo (RF-04, D-034, D-045). */
@Component({
  selector: 'app-schedule-form',
  imports: [ToggleSwitch],
  templateUrl: './schedule-form.html',
})
export class ScheduleForm implements OnInit {
  private readonly settings = inject(ClinicSettingsService);

  readonly horario = input.required<readonly HorarioAtencion[]>();
  readonly pausaInicio = input.required<string | null>();
  readonly pausaFin = input.required<string | null>();

  protected readonly texts = SETTINGS_TEXTS;
  protected readonly options = HALF_HOUR_OPTIONS;
  protected readonly days = signal<DaySchedule[]>([]);
  protected readonly pause = signal<PauseSchedule>({ activa: false, ...DEFAULT_PAUSE });

  protected readonly saving = signal(false);
  private readonly status = signal<'saved' | 'error' | ScheduleError | null>(null);
  protected readonly message = computed(() => {
    const status = this.status();
    const t = SETTINGS_TEXTS;
    if (status === null) return null;
    if (status === 'saved') return t.saved;
    if (status === 'error') return t.saveError;
    if (status.kind === 'pause-order') return t.schedule.pauseOrder;
    return t.schedule.dayOrder(t.schedule.days[status.diaSemana]);
  });
  protected readonly failed = computed(() => this.status() !== 'saved');
  protected readonly saveLabel = computed(() =>
    this.saving() ? SETTINGS_TEXTS.saving : SETTINGS_TEXTS.save,
  );

  ngOnInit(): void {
    this.days.set(toDaySchedules(this.horario()));
    const inicio = this.pausaInicio();
    const fin = this.pausaFin();
    this.pause.set(
      inicio && fin ? { activa: true, inicio, fin } : { activa: false, ...DEFAULT_PAUSE },
    );
  }

  protected toggleDay(diaSemana: number): void {
    this.updateDay(diaSemana, (day) => ({
      ...day,
      atiende: !day.atiende,
      abre: day.abre || DEFAULT_OPENING,
      cierra: day.cierra || DEFAULT_CLOSING,
    }));
  }

  protected setDayTime(diaSemana: number, field: 'abre' | 'cierra', event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.updateDay(diaSemana, (day) => ({ ...day, [field]: value }));
  }

  protected togglePause(): void {
    this.pause.update((pause) => ({ ...pause, activa: !pause.activa }));
    this.status.set(null);
  }

  protected setPauseTime(field: 'inicio' | 'fin', event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.pause.update((pause) => ({ ...pause, [field]: value }));
    this.status.set(null);
  }

  protected async save(): Promise<void> {
    if (this.saving()) return;
    const error = validateSchedule(this.days(), this.pause());
    if (error) {
      this.status.set(error);
      return;
    }
    this.saving.set(true);
    this.status.set(null);
    try {
      const pause = this.pause();
      await this.settings.saveSchedule(
        toHorario(this.days()),
        pause.activa ? { inicio: pause.inicio, fin: pause.fin } : null,
      );
      this.status.set('saved');
    } catch {
      this.status.set('error');
    } finally {
      this.saving.set(false);
    }
  }

  private updateDay(diaSemana: number, change: (day: DaySchedule) => DaySchedule): void {
    this.days.update((days) => days.map((day) => (day.diaSemana === diaSemana ? change(day) : day)));
    this.status.set(null);
  }
}
