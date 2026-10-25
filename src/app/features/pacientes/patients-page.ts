import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { documentLabel, listName, patientAge } from './display';
import type { Paciente } from './models';
import { PatientsService, SEARCH_LIMIT } from './patients-service';
import { PATIENTS_TEXTS } from './texts';

/** Espera tras la última tecla antes de buscar. */
const SEARCH_DEBOUNCE_MS = 300;

interface PatientRow {
  readonly id: string;
  readonly name: string;
  readonly historyNumber: string;
  readonly document: string;
  readonly celular: string;
  readonly age: string;
  readonly activo: boolean;
}

function toRow(paciente: Paciente): PatientRow {
  return {
    id: paciente.id,
    name: listName(paciente),
    historyNumber: PATIENTS_TEXTS.historyNumber(paciente.numeroHistoria),
    document: documentLabel(paciente),
    celular: paciente.celular,
    age: patientAge(paciente),
    activo: paciente.activo,
  };
}

/** Lista de pacientes con búsqueda por nombre, apellido, cédula o celular (RF-06). */
@Component({
  selector: 'app-patients-page',
  imports: [RouterLink],
  templateUrl: './patients-page.html',
})
export class PatientsPage implements OnInit {
  private readonly patients = inject(PatientsService);

  protected readonly texts = PATIENTS_TEXTS;
  protected readonly query = signal('');
  protected readonly state = signal<'loading' | 'error' | 'ready'>('loading');
  protected readonly rows = signal<PatientRow[]>([]);
  protected readonly searching = computed(() => this.query().trim() !== '');
  protected readonly emptyMessage = computed(() =>
    this.searching() ? PATIENTS_TEXTS.noResults(this.query().trim()) : PATIENTS_TEXTS.emptyList,
  );
  protected readonly emptyAction = computed(() =>
    this.searching() ? PATIENTS_TEXTS.registerNew : PATIENTS_TEXTS.registerFirst,
  );
  /** "12 pacientes", "3 resultados" o, si llega al límite, que se busque para ver a otros. */
  protected readonly countLabel = computed(() => {
    const n = this.rows().length;
    if (n >= SEARCH_LIMIT) return PATIENTS_TEXTS.limited(SEARCH_LIMIT);
    return this.searching() ? PATIENTS_TEXTS.resultsCount(n) : PATIENTS_TEXTS.count(n);
  });

  private timer: ReturnType<typeof setTimeout> | undefined;
  /** Solo cuenta la respuesta de la última búsqueda, aunque las anteriores lleguen tarde. */
  private requestId = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  ngOnInit(): void {
    void this.load();
  }

  protected onSearch(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.load(), SEARCH_DEBOUNCE_MS);
  }

  protected async load(): Promise<void> {
    const id = ++this.requestId;
    // Con resultados a la vista no se muestra "Buscando…": se reemplazan al llegar los nuevos
    if (this.state() !== 'ready') this.state.set('loading');
    try {
      const found = await this.patients.search(this.query());
      if (id !== this.requestId) return;
      this.rows.set(found.map(toRow));
      this.state.set('ready');
    } catch {
      if (id === this.requestId) this.state.set('error');
    }
  }
}
