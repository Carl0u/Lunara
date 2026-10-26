import { Component, computed, DestroyRef, inject, input, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { isAppError } from '../../core/app-error';
import { todayIso } from '../../core/regional';
import { ageOn, formatAge } from './age';
import { isCedulaFormat, isValidCedula } from './cedula';
import {
  CANALES_LLEGADA,
  TIPOS_DOCUMENTO,
  type CanalLlegada,
  type DatosPaciente,
  type PacienteExistente,
  type TipoDocumento,
} from './models';
import { REGISTERED_STATE } from './navigation-state';
import { PatientsService, type PatientError } from './patients-service';
import { PATIENTS_TEXTS } from './texts';

const CELULAR_PATTERN = /^09\d{8}$/;

function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value.trim() ? null : { required: true };
}

function cedulaFormat(control: AbstractControl<string>): ValidationErrors | null {
  return isCedulaFormat(control.value.trim()) ? null : { cedulaFormat: true };
}

function notFuture(control: AbstractControl<string>): ValidationErrors | null {
  return control.value && control.value > todayIso() ? { futureDate: true } : null;
}

type Field = 'nombres' | 'apellidos' | 'numeroDocumento' | 'fechaNacimiento' | 'celular' | 'correo';
type SaveError = 'invalid' | 'duplicate' | 'failed';

/** Registro y edición de un paciente (RF-05). Sin `id`, registra uno nuevo. */
@Component({
  selector: 'app-patient-form-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './patient-form-page.html',
})
export class PatientFormPage implements OnInit {
  private readonly patients = inject(PatientsService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /** Viene de la ruta /pacientes/:id/editar. */
  readonly id = input<string | undefined>(undefined);

  protected readonly texts = PATIENTS_TEXTS;
  protected readonly tiposDocumento = TIPOS_DOCUMENTO;
  protected readonly canales = CANALES_LLEGADA;
  protected readonly today = todayIso();

  protected readonly form = inject(NonNullableFormBuilder).group({
    nombres: ['', notBlank],
    apellidos: ['', notBlank],
    tipoDocumento: ['cedula' as TipoDocumento],
    numeroDocumento: ['', [notBlank, cedulaFormat]],
    fechaNacimiento: ['', [Validators.required, notFuture]],
    profesion: [''],
    celular: ['', [Validators.required, Validators.pattern(CELULAR_PATTERN)]],
    correo: ['', Validators.email],
    canalLlegada: ['' as CanalLlegada | ''],
  });

  protected readonly state = signal<'loading' | 'error' | 'ready'>('ready');
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly saveError = signal<SaveError | null>(null);
  protected readonly existing = signal<PacienteExistente | null>(null);

  private readonly values = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  protected readonly tipoDocumento = computed(() => this.values().tipoDocumento ?? 'cedula');
  protected readonly age = computed(() => {
    const fecha = this.values().fechaNacimiento;
    return fecha && fecha <= this.today ? formatAge(ageOn(fecha, this.today)) : null;
  });
  /** D-042: el dígito verificador solo avisa; deja guardar. */
  protected readonly cedulaWarning = computed(() => {
    const numero = (this.values().numeroDocumento ?? '').trim();
    return this.tipoDocumento() === 'cedula' && isCedulaFormat(numero) && !isValidCedula(numero);
  });
  protected readonly isEdit = computed(() => this.id() !== undefined);
  protected readonly title = computed(() =>
    this.isEdit() ? PATIENTS_TEXTS.form.titleEdit : PATIENTS_TEXTS.form.titleNew,
  );
  protected readonly cancelLink = computed(() => {
    const id = this.id();
    return id ? ['/pacientes', id] : ['/pacientes'];
  });
  protected readonly saveLabel = computed(() =>
    this.saving() ? PATIENTS_TEXTS.form.saving : PATIENTS_TEXTS.form.save,
  );

  constructor() {
    this.form.controls.tipoDocumento.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((tipo) => this.applyDocumentRules(tipo));
  }

  ngOnInit(): void {
    const id = this.id();
    if (id) void this.loadPatient(id);
  }

  /** Mensaje de error de un campo, solo después de tocarlo o de intentar guardar. */
  protected errorFor(field: Field): string | null {
    const control = this.form.controls[field];
    if (control.valid || control.disabled || (!control.touched && !this.submitted())) return null;
    const errors = PATIENTS_TEXTS.form.errors;
    if (control.hasError('required')) return errors.required;
    if (control.hasError('cedulaFormat')) return errors.cedulaFormat;
    if (control.hasError('futureDate')) return errors.futureDate;
    if (field === 'celular') return errors.celular;
    if (field === 'correo') return errors.correo;
    return null;
  }

  protected numeroLabel(): string {
    return this.tipoDocumento() === 'pasaporte'
      ? PATIENTS_TEXTS.fields.numeroPasaporte
      : PATIENTS_TEXTS.fields.numeroCedula;
  }

  protected async save(): Promise<void> {
    if (this.saving()) return;
    this.submitted.set(true);
    this.existing.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.saveError.set('invalid');
      return;
    }

    this.saving.set(true);
    this.saveError.set(null);
    try {
      const id = this.id();
      const datos = this.toDatos();
      const saved = id ? await this.patients.update(id, datos) : await this.patients.create(datos);
      // Al registrar, la ficha recibe el aviso para sellar el N° de historia
      await this.router.navigate(['/pacientes', saved.id], {
        state: id ? undefined : { [REGISTERED_STATE]: true },
      });
    } catch (error) {
      if (isAppError(error, 'duplicate')) {
        this.saveError.set('duplicate');
        this.existing.set((error as PatientError).detail);
      } else {
        this.saveError.set('failed');
      }
    } finally {
      this.saving.set(false);
    }
  }

  private async loadPatient(id: string): Promise<void> {
    this.state.set('loading');
    try {
      const p = await this.patients.get(id);
      this.form.setValue({
        nombres: p.nombres,
        apellidos: p.apellidos,
        tipoDocumento: p.tipoDocumento,
        numeroDocumento: p.numeroDocumento ?? '',
        fechaNacimiento: p.fechaNacimiento,
        profesion: p.profesion ?? '',
        celular: p.celular,
        correo: p.correo ?? '',
        canalLlegada: p.canalLlegada ?? '',
      });
      this.state.set('ready');
    } catch {
      this.state.set('error');
    }
  }

  /** Cédula: 10 dígitos. Pasaporte: obligatorio. Sin documento: el campo se desactiva. */
  private applyDocumentRules(tipo: TipoDocumento): void {
    const numero = this.form.controls.numeroDocumento;
    if (tipo === 'sin_documento') {
      numero.setValue('');
      numero.disable();
      return;
    }
    numero.enable();
    numero.setValidators(tipo === 'cedula' ? [notBlank, cedulaFormat] : [notBlank]);
    numero.updateValueAndValidity();
  }

  private toDatos(): DatosPaciente {
    const v = this.form.getRawValue();
    return {
      nombres: v.nombres,
      apellidos: v.apellidos,
      tipoDocumento: v.tipoDocumento,
      numeroDocumento: v.tipoDocumento === 'sin_documento' ? null : v.numeroDocumento,
      fechaNacimiento: v.fechaNacimiento,
      profesion: v.profesion,
      celular: v.celular,
      correo: v.correo,
      canalLlegada: v.canalLlegada || null,
    };
  }
}
