import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { AUDITORIA_TEXTS } from '../auditoria/texts';
import { USUARIAS_TEXTS } from '../usuarias/texts';
import { ClinicDataForm } from './clinic-data-form';
import { ClinicSettingsService } from './clinic-settings-service';
import type { Configuracion, DatosClinica } from './models';
import { ScheduleForm } from './schedule-form';
import { ServicesList } from './services-list';
import { SETTINGS_TEXTS } from './texts';

/** Configuración de la clínica (RF-04) y lista de servicios (RF-15). Ambas usuarias la editan (D-032). */
@Component({
  selector: 'app-settings-page',
  imports: [ClinicDataForm, RouterLink, ScheduleForm, ServicesList],
  templateUrl: './settings-page.html',
})
export class SettingsPage implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly settings = inject(ClinicSettingsService);

  protected readonly texts = SETTINGS_TEXTS;
  protected readonly usuarias = USUARIAS_TEXTS.settingsCard;
  protected readonly actividad = AUDITORIA_TEXTS.settingsCard;
  protected readonly state = signal<'loading' | 'error' | 'ready'>('loading');
  protected readonly config = signal<Configuracion | null>(null);

  ngOnInit(): void {
    void this.load();
  }

  protected async load(): Promise<void> {
    const clinicaId = this.auth.session()?.clinica.id;
    if (!clinicaId) return;
    this.state.set('loading');
    try {
      this.config.set(await this.settings.load(clinicaId));
      this.state.set('ready');
    } catch {
      this.state.set('error');
    }
  }

  protected onClinicSaved(datos: DatosClinica): void {
    this.auth.updateClinicName(datos.nombreComercial);
  }
}
