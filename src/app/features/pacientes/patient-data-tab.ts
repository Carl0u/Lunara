import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { CurrentPatient } from './current-patient';
import { documentLabel, patientAge } from './display';
import { PATIENTS_TEXTS } from './texts';

/** Pestaña "Datos" de la ficha: los datos de registro del paciente (RF-05). */
@Component({
  selector: 'app-patient-data-tab',
  imports: [RouterLink, DatePipe],
  template: `
    @if (rows(); as data) {
      <section class="card">
        <dl class="grid gap-x-6 gap-y-4 sm:grid-cols-2">
          @for (row of data.items; track row.label) {
            <div>
              <dt class="text-sm font-medium text-stone-500">{{ row.label }}</dt>
              <dd class="mt-0.5 text-stone-900">{{ row.value }}</dd>
            </div>
          }
          <div>
            <dt class="text-sm font-medium text-stone-500">{{ texts.fields.fechaNacimiento }}</dt>
            <dd class="mt-0.5 text-stone-900">{{ data.fechaNacimiento | date }} ({{ data.age }})</dd>
          </div>
        </dl>
        <div class="mt-6 flex justify-end">
          <a [routerLink]="['/pacientes', data.id, 'editar']" class="btn-secondary min-h-12">
            {{ texts.detail.edit }}
          </a>
        </div>
      </section>
    }
  `,
})
export class PatientDataTab {
  private readonly current = inject(CurrentPatient);
  protected readonly texts = PATIENTS_TEXTS;

  protected readonly rows = computed(() => {
    const p = this.current.paciente();
    if (!p) return null;
    const f = PATIENTS_TEXTS.fields;
    const none = f.notSpecified;
    return {
      id: p.id,
      // La fecha llega "AAAA-MM-DD": se pasa como mediodía para que la zona horaria no cambie el día
      fechaNacimiento: `${p.fechaNacimiento}T12:00:00`,
      age: patientAge(p),
      items: [
        { label: f.nombres, value: p.nombres },
        { label: f.apellidos, value: p.apellidos },
        { label: f.documento, value: documentLabel(p) },
        { label: f.celular, value: p.celular },
        { label: f.profesion, value: p.profesion ?? none },
        { label: f.correo, value: p.correo ?? none },
        { label: f.canal, value: p.canalLlegada ? PATIENTS_TEXTS.channels[p.canalLlegada] : none },
      ],
    };
  });
}
