import { Component, computed, inject } from '@angular/core';
import { CurrentPatient } from '../pacientes/current-patient';
import { SECTION_PLACEHOLDER_TEXTS } from '../../shared/section-placeholder/texts';
import { Odontogram } from './odontogram';

/**
 * Pestaña "Historia clínica" de la ficha. En T7 se agrega el resto de la historia del Word alrededor
 * del odontograma (después del examen estomatognático y antes de los indicadores).
 */
@Component({
  selector: 'app-odontogram-tab',
  imports: [Odontogram],
  template: `
    <p class="mb-3 text-sm text-stone-500">{{ pendingNote }}</p>
    @if (pacienteId(); as id) {
      <app-odontogram [pacienteId]="id" />
    }
  `,
})
export class OdontogramTab {
  private readonly current = inject(CurrentPatient);
  protected readonly pacienteId = computed(() => this.current.paciente()?.id ?? null);
  protected readonly pendingNote = SECTION_PLACEHOLDER_TEXTS.historyPending;
}
