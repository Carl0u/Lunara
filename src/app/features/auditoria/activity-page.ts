import { DatePipe } from '@angular/common';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { formatIsoDate, todayIso } from '../../core/regional';
import { AuditoriaService } from './auditoria-service';
import { describirEntrada } from './describe';
import type { EntradaAuditoria } from './models';
import { AUDITORIA_TEXTS } from './texts';

/** Espera tras la última tecla antes de buscar. */
const SEARCH_DEBOUNCE_MS = 300;
const DAY_MS = 24 * 60 * 60 * 1000;

interface Fila {
  readonly id: number;
  readonly registradoEn: string;
  readonly usuaria: string;
  readonly texto: string;
  readonly paciente: EntradaAuditoria['paciente'];
}

interface Dia {
  readonly clave: string;
  readonly titulo: string;
  readonly filas: Fila[];
}

/** Hoy, Ayer o dd/mm/aaaa, con el día de Ecuador. */
function tituloDia(dia: string, hoy: string, ayer: string): string {
  if (dia === hoy) return AUDITORIA_TEXTS.today;
  if (dia === ayer) return AUDITORIA_TEXTS.yesterday;
  return formatIsoDate(dia);
}

/**
 * Registro de actividad (AM 5216, D-063): solo lectura, lo más reciente primero, agrupado por día y
 * filtrable por paciente.
 */
@Component({
  selector: 'app-activity-page',
  imports: [DatePipe, RouterLink],
  templateUrl: './activity-page.html',
})
export class ActivityPage implements OnInit {
  private readonly service = inject(AuditoriaService);

  protected readonly texts = AUDITORIA_TEXTS;
  protected readonly query = signal('');
  protected readonly state = signal<'loading' | 'error' | 'ready'>('loading');
  private readonly entradas = signal<readonly EntradaAuditoria[]>([]);
  protected readonly hayMas = signal(false);
  protected readonly loadingMore = signal(false);
  protected readonly moreError = signal(false);

  protected readonly dias = computed<Dia[]>(() => {
    const ahora = new Date();
    const hoy = todayIso(ahora);
    const ayer = todayIso(new Date(ahora.getTime() - DAY_MS));
    const dias: Dia[] = [];
    for (const e of this.entradas()) {
      const clave = todayIso(new Date(e.registradoEn));
      let dia = dias.at(-1);
      if (dia?.clave !== clave) {
        dia = { clave, titulo: tituloDia(clave, hoy, ayer), filas: [] };
        dias.push(dia);
      }
      dia.filas.push({
        id: e.id,
        registradoEn: e.registradoEn,
        usuaria: e.usuaria ?? AUDITORIA_TEXTS.system,
        texto: describirEntrada(e),
        paciente: e.paciente,
      });
    }
    return dias;
  });
  protected readonly emptyMessage = computed(() =>
    this.query().trim() ? AUDITORIA_TEXTS.noResults(this.query().trim()) : AUDITORIA_TEXTS.empty,
  );

  private timer: ReturnType<typeof setTimeout> | undefined;
  /** Solo cuenta la respuesta de la última búsqueda. */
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
    if (this.state() !== 'ready') this.state.set('loading');
    try {
      const pagina = await this.service.list({ paciente: this.query() });
      if (id !== this.requestId) return;
      this.entradas.set(pagina.entradas);
      this.hayMas.set(pagina.hayMas);
      this.moreError.set(false);
      this.state.set('ready');
    } catch {
      if (id === this.requestId) this.state.set('error');
    }
  }

  protected async loadMore(): Promise<void> {
    const ultima = this.entradas().at(-1);
    if (!ultima || this.loadingMore()) return;
    const id = this.requestId;
    this.loadingMore.set(true);
    this.moreError.set(false);
    try {
      const pagina = await this.service.list({ paciente: this.query(), antesDe: ultima.id });
      if (id !== this.requestId) return;
      this.entradas.update((actuales) => [...actuales, ...pagina.entradas]);
      this.hayMas.set(pagina.hayMas);
    } catch {
      this.moreError.set(true);
    } finally {
      this.loadingMore.set(false);
    }
  }
}
