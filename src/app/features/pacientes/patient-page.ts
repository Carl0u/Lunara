import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CurrentPatient } from './current-patient';
import { fullName, patientAge } from './display';
import { REGISTERED_STATE } from './navigation-state';
import { isAppError } from '../../core/app-error';
import { AuditoriaService } from '../auditoria/auditoria-service';
import { PatientsService } from './patients-service';
import { PATIENTS_TEXTS } from './texts';

/** Cuánto se ve "Paciente registrado". */
const REGISTERED_MS = 6000;

/** Ficha única del paciente (RF-07): encabezado y pestañas. */
@Component({
  selector: 'app-patient-page',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  providers: [CurrentPatient],
  templateUrl: './patient-page.html',
})
export class PatientPage {
  private readonly patients = inject(PatientsService);
  private readonly current = inject(CurrentPatient);
  private readonly auditoria = inject(AuditoriaService);

  /** Viene de la ruta /pacientes/:id. */
  readonly id = input.required<string>();

  protected readonly texts = PATIENTS_TEXTS;
  protected readonly state = signal<'loading' | 'not-found' | 'error' | 'ready'>('loading');
  /** Recién registrado: el N° de historia cae como un sello y se confirma el registro. */
  protected readonly registrado = signal(takeRegisteredState());
  protected readonly header = computed(() => {
    const p = this.current.paciente();
    return p
      ? {
          name: fullName(p),
          historyNumber: PATIENTS_TEXTS.historyNumber(p.numeroHistoria),
          age: patientAge(p),
        }
      : null;
  });
  protected readonly tabs = [
    { path: '.', label: PATIENTS_TEXTS.detail.tabs.datos, exact: true },
    { path: 'citas', label: PATIENTS_TEXTS.detail.tabs.citas, exact: false },
    { path: 'historia', label: PATIENTS_TEXTS.detail.tabs.historia, exact: false },
    { path: 'evoluciones', label: PATIENTS_TEXTS.detail.tabs.evoluciones, exact: false },
  ] as const;

  constructor() {
    // Carga de nuevo si cambia el id (por ejemplo, desde el aviso de documento repetido)
    effect(() => {
      const id = this.id();
      untracked(() => void this.load(id));
    });
    if (this.registrado()) {
      const timer = setTimeout(() => this.registrado.set(false), REGISTERED_MS);
      inject(DestroyRef).onDestroy(() => clearTimeout(timer));
    }
  }

  protected async load(id = this.id()): Promise<void> {
    this.state.set('loading');
    try {
      this.current.paciente.set(await this.patients.get(id));
      this.state.set('ready');
      // Constancia de quién abrió la ficha (AM 5216); si falla, la ficha se sigue mostrando
      this.auditoria.registerOpening(id).catch(() => undefined);
    } catch (error) {
      this.state.set(isAppError(error, 'not-found') ? 'not-found' : 'error');
    }
  }
}

/** Lee la marca de "recién registrado" y la borra del historial: al recargar ya no se repite. */
function takeRegisteredState(): boolean {
  const state = history.state as Record<string, unknown> | null;
  if (!state?.[REGISTERED_STATE]) return false;
  history.replaceState({ ...state, [REGISTERED_STATE]: false }, '');
  return true;
}
