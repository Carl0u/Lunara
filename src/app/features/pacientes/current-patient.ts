import { Injectable, signal } from '@angular/core';
import type { Paciente } from './models';

/** El paciente de la ficha abierta; lo comparten las pestañas de la ficha. */
@Injectable()
export class CurrentPatient {
  readonly paciente = signal<Paciente | null>(null);
}
