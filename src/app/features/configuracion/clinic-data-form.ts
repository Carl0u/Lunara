import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import {
  ClinicSettingsService,
  LOGO_MAX_BYTES,
  LOGO_TYPES,
} from './clinic-settings-service';
import type { ClinicaConfiguracion, DatosClinica } from './models';
import { SETTINGS_TEXTS } from './texts';

type SaveStatus = 'saved' | 'error' | 'name-required';
type LogoStatus = 'uploaded' | 'wrong-type' | 'too-big' | 'error';

/** Datos de la clínica, encabezado de la historia y logo (RF-04). */
@Component({
  selector: 'app-clinic-data-form',
  imports: [ReactiveFormsModule],
  templateUrl: './clinic-data-form.html',
})
export class ClinicDataForm implements OnInit {
  private readonly settings = inject(ClinicSettingsService);

  readonly clinica = input.required<ClinicaConfiguracion>();
  readonly saved = output<DatosClinica>();

  protected readonly texts = SETTINGS_TEXTS;
  protected readonly form = inject(NonNullableFormBuilder).group({
    nombreComercial: '',
    direccion: '',
    ciudad: '',
    telefono: '',
    encabezadoLinea1: '',
    encabezadoLinea2: '',
  });

  protected readonly saving = signal(false);
  private readonly saveStatus = signal<SaveStatus | null>(null);
  protected readonly saveMessage = computed(() => {
    switch (this.saveStatus()) {
      case 'saved':
        return SETTINGS_TEXTS.saved;
      case 'error':
        return SETTINGS_TEXTS.saveError;
      case 'name-required':
        return SETTINGS_TEXTS.clinic.nameRequired;
      default:
        return null;
    }
  });
  protected readonly saveFailed = computed(() => this.saveStatus() !== 'saved');

  protected readonly logoUrl = signal<string | null>(null);
  protected readonly uploading = signal(false);
  private readonly logoStatus = signal<LogoStatus | null>(null);
  protected readonly logoMessage = computed(() => {
    const t = SETTINGS_TEXTS.header;
    switch (this.logoStatus()) {
      case 'uploaded':
        return t.logoUploaded;
      case 'wrong-type':
        return t.logoWrongType;
      case 'too-big':
        return t.logoTooBig;
      case 'error':
        return t.logoError;
      default:
        return null;
    }
  });
  protected readonly logoFailed = computed(() => this.logoStatus() !== 'uploaded');
  protected readonly logoButtonLabel = computed(() => {
    if (this.uploading()) return SETTINGS_TEXTS.header.uploading;
    return this.logoUrl() ? SETTINGS_TEXTS.header.changeLogo : SETTINGS_TEXTS.header.uploadLogo;
  });
  protected readonly saveLabel = computed(() =>
    this.saving() ? SETTINGS_TEXTS.saving : SETTINGS_TEXTS.save,
  );

  ngOnInit(): void {
    const c = this.clinica();
    this.form.setValue({
      nombreComercial: c.nombreComercial,
      direccion: c.direccion ?? '',
      ciudad: c.ciudad ?? '',
      telefono: c.telefono ?? '',
      encabezadoLinea1: c.encabezadoLinea1 ?? '',
      encabezadoLinea2: c.encabezadoLinea2 ?? '',
    });
    if (c.logoRuta) void this.showLogo(c.logoRuta);
  }

  protected async save(): Promise<void> {
    if (this.saving()) return;
    const datos = this.form.getRawValue();
    if (!datos.nombreComercial.trim()) {
      this.saveStatus.set('name-required');
      return;
    }
    this.saving.set(true);
    this.saveStatus.set(null);
    try {
      const saved = await this.settings.saveClinic(this.clinica().id, datos);
      this.form.setValue({
        nombreComercial: saved.nombreComercial,
        direccion: saved.direccion ?? '',
        ciudad: saved.ciudad ?? '',
        telefono: saved.telefono ?? '',
        encabezadoLinea1: saved.encabezadoLinea1 ?? '',
        encabezadoLinea2: saved.encabezadoLinea2 ?? '',
      });
      this.saveStatus.set('saved');
      this.saved.emit(saved);
    } catch {
      this.saveStatus.set('error');
    } finally {
      this.saving.set(false);
    }
  }

  protected async uploadLogo(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    // Permite volver a elegir el mismo archivo
    input.value = '';
    if (!file || this.uploading()) return;

    if (!(LOGO_TYPES as readonly string[]).includes(file.type)) {
      this.logoStatus.set('wrong-type');
      return;
    }
    if (file.size > LOGO_MAX_BYTES) {
      this.logoStatus.set('too-big');
      return;
    }

    this.uploading.set(true);
    this.logoStatus.set(null);
    try {
      const path = await this.settings.uploadLogo(this.clinica().id, file);
      await this.showLogo(path);
      this.logoStatus.set('uploaded');
    } catch {
      this.logoStatus.set('error');
    } finally {
      this.uploading.set(false);
    }
  }

  private async showLogo(path: string): Promise<void> {
    this.logoUrl.set(await this.settings.logoUrl(path));
  }
}
