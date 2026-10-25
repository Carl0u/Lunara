import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CurrentPatient } from './current-patient';
import { documentLabel, fullName, patientAge } from './display';
import { PatientError, PatientsService } from './patients-service';
import { PATIENTS_TEXTS } from './texts';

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

  /** Viene de la ruta /pacientes/:id. */
  readonly id = input.required<string>();

  protected readonly texts = PATIENTS_TEXTS;
  protected readonly state = signal<'loading' | 'not-found' | 'error' | 'ready'>('loading');
  protected readonly header = computed(() => {
    const p = this.current.paciente();
    return p
      ? {
          name: fullName(p),
          historyNumber: PATIENTS_TEXTS.historyNumber(p.numeroHistoria),
          age: patientAge(p),
          document: documentLabel(p),
          celular: p.celular,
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
  }

  protected async load(id = this.id()): Promise<void> {
    this.state.set('loading');
    try {
      this.current.paciente.set(await this.patients.get(id));
      this.state.set('ready');
    } catch (error) {
      this.state.set(error instanceof PatientError && error.kind === 'not-found' ? 'not-found' : 'error');
    }
  }
}
