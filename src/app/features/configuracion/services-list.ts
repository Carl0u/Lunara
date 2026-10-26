import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { isAppError } from '../../core/app-error';
import { ClinicSettingsService } from './clinic-settings-service';
import type { Servicio } from './models';
import { SETTINGS_TEXTS } from './texts';

type ServiceError = 'name-required' | 'duplicate' | 'failed';
const NEW_ROW = 'nuevo';

/** Lista de servicios editable (RF-15): agregar, renombrar, desactivar y activar. */
@Component({
  selector: 'app-services-list',
  templateUrl: './services-list.html',
})
export class ServicesList implements OnInit {
  private readonly settings = inject(ClinicSettingsService);

  readonly servicios = input.required<readonly Servicio[]>();

  protected readonly texts = SETTINGS_TEXTS;
  protected readonly newRow = NEW_ROW;
  protected readonly list = signal<Servicio[]>([]);
  protected readonly editingId = signal<string | null>(null);
  protected readonly editName = signal('');
  protected readonly newName = signal('');
  /** Fila que está guardando (id del servicio o "nuevo"): evita el doble toque. */
  protected readonly busy = signal<string | null>(null);
  private readonly error = signal<{ row: string; kind: ServiceError } | null>(null);

  protected readonly errorRow = computed(() => this.error()?.row ?? null);
  protected readonly errorMessage = computed(() => {
    switch (this.error()?.kind) {
      case 'name-required':
        return SETTINGS_TEXTS.services.nameRequired;
      case 'duplicate':
        return SETTINGS_TEXTS.services.duplicate;
      case 'failed':
        return SETTINGS_TEXTS.saveError;
      default:
        return null;
    }
  });

  ngOnInit(): void {
    this.list.set([...this.servicios()]);
  }

  protected startEdit(servicio: Servicio): void {
    this.editingId.set(servicio.id);
    this.editName.set(servicio.nombre);
    this.error.set(null);
  }

  protected cancelEdit(): void {
    this.editingId.set(null);
    this.error.set(null);
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected async saveEdit(servicio: Servicio): Promise<void> {
    const nombre = this.editName().trim();
    if (!nombre) {
      this.error.set({ row: servicio.id, kind: 'name-required' });
      return;
    }
    if (nombre === servicio.nombre) {
      this.cancelEdit();
      return;
    }
    await this.run(servicio.id, async () => {
      this.replace(await this.settings.updateService(servicio.id, { nombre }));
      this.editingId.set(null);
    });
  }

  protected async toggleActive(servicio: Servicio): Promise<void> {
    await this.run(servicio.id, async () => {
      this.replace(await this.settings.updateService(servicio.id, { activo: !servicio.activo }));
    });
  }

  protected async add(): Promise<void> {
    const nombre = this.newName().trim();
    if (!nombre) {
      this.error.set({ row: NEW_ROW, kind: 'name-required' });
      return;
    }
    const orden = Math.max(0, ...this.list().map((s) => s.orden)) + 1;
    await this.run(NEW_ROW, async () => {
      const created = await this.settings.addService(nombre, orden);
      this.list.update((list) => [...list, created]);
      this.newName.set('');
    });
  }

  private async run(row: string, action: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(row);
    this.error.set(null);
    try {
      await action();
    } catch (error) {
      const kind = isAppError(error, 'duplicate') ? 'duplicate' : 'failed';
      this.error.set({ row, kind });
    } finally {
      this.busy.set(null);
    }
  }

  private replace(updated: Servicio): void {
    this.list.update((list) => list.map((s) => (s.id === updated.id ? updated : s)));
  }
}
