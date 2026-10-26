import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
  type WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
} from '@angular/forms';
import { toAppError } from '../../core/app-error';
import { AuthService } from '../../core/auth/auth-service';
import { formatIsoDate, todayIso } from '../../core/regional';
import { Odontogram } from '../odontograma/odontogram';
import { CurrentPatient } from '../pacientes/current-patient';
import { fullName, patientAge } from '../pacientes/display';
import { PATIENTS_TEXTS } from '../pacientes/texts';
import {
  SegmentedControl,
  type SegmentOption,
} from '../../shared/segmented-control/segmented-control';
import { SignatureSheet } from '../../shared/signature-sheet/signature-sheet';
import type { HasUnsavedChanges } from '../../shared/unsaved-changes';
import { prefersReducedMotion } from '../../shared/media-query';
import { HistoriaService, type FirmaSubida } from './historia-service';
import { ANTECEDENTES, estadoFirma, EXAMEN, historiaVacia } from './mapping';
import {
  ENFERMEDADES_PERIODONTALES,
  type DatosHistoria,
  type FirmaDeclaracion,
  type HistoriaClinica,
} from './models';
import { HISTORIA_TEXTS } from './texts';

type Controles = { [K in keyof DatosHistoria]: FormControl<DatosHistoria[K]> };
type Seccion = keyof typeof HISTORIA_TEXTS.sections;

const SECCIONES: readonly Seccion[] = [
  'antecedentes',
  'declaracion',
  'examen',
  'odontograma',
  'indicadores',
];
/** Cuánto se ve "Guardado" o "Declaración firmada". */
const SAVED_MS = 4000;

function entero0a52(control: AbstractControl<number | null>): ValidationErrors | null {
  const valor = control.value;
  return valor === null || (Number.isInteger(valor) && valor >= 0 && valor <= 52)
    ? null
    : { totalDientes: true };
}

function rango(max: number): SegmentOption[] {
  return Array.from({ length: max + 1 }, (_, n) => ({ value: n, label: String(n) }));
}

/**
 * Pestaña "Historia clínica" (RF-26 a RF-31): todo el Word en su orden, con el odontograma en su
 * lugar. Se guarda con un botón y avisa si se sale con cambios sin guardar. La declaración se firma
 * en una hoja aparte y pide firma nueva si cambian los antecedentes (D-052).
 */
@Component({
  selector: 'app-historia-page',
  imports: [DatePipe, Odontogram, ReactiveFormsModule, SegmentedControl, SignatureSheet],
  templateUrl: './historia-page.html',
  host: { '(window:beforeunload)': 'onBeforeUnload($event)' },
})
export class HistoriaPage implements HasUnsavedChanges {
  private readonly service = inject(HistoriaService);
  private readonly auth = inject(AuthService);
  private readonly current = inject(CurrentPatient);

  protected readonly texts = HISTORIA_TEXTS;
  readonly leaveConfirm = HISTORIA_TEXTS.save.leaveConfirm;
  protected readonly secciones = SECCIONES;
  protected readonly antecedentes = ANTECEDENTES.map((a) => ({
    ...a,
    label:
      HISTORIA_TEXTS.antecedentes.labels[
        a.clave as keyof typeof HISTORIA_TEXTS.antecedentes.labels
      ],
  }));
  protected readonly examen = EXAMEN.map((clave) => ({
    clave,
    label: HISTORIA_TEXTS.examen.labels[clave as keyof typeof HISTORIA_TEXTS.examen.labels],
  }));
  protected readonly siNo: SegmentOption[] = [
    { value: true, label: HISTORIA_TEXTS.antecedentes.yes },
    { value: false, label: HISTORIA_TEXTS.antecedentes.no },
  ];
  protected readonly cero3 = rango(3);
  protected readonly cero1 = rango(1);
  protected readonly periodontal: SegmentOption[] = ENFERMEDADES_PERIODONTALES.map((e) => ({
    value: e,
    label: HISTORIA_TEXTS.indicadores.periodontal[e],
  }));

  protected readonly form = inject(NonNullableFormBuilder).group(this.controles());

  protected readonly state = signal<'loading' | 'error' | 'ready'>('loading');
  private readonly historia = signal<HistoriaClinica | null>(null);
  protected readonly firma = signal<FirmaDeclaracion | null>(null);
  private readonly ciudad = signal<string | null>(null);

  protected readonly saving = signal(false);
  /** conflict: otro dispositivo guardó después de abrirla; no se sobrescribe, se recarga. */
  protected readonly saveError = signal<'invalid' | 'offline' | 'conflict' | 'failed' | null>(null);
  protected readonly justSaved = signal(false);
  protected readonly dirty = signal(false);

  protected readonly signing = signal(false);
  protected readonly savingSignature = signal(false);
  protected readonly signatureError = signal<string | null>(null);
  protected readonly justSigned = signal(false);

  private readonly values = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });
  /** Lo que hay en la pantalla ahora (para mostrar "Especifique" al responder Sí). */
  protected readonly respuestas = computed(() => {
    this.values();
    return this.form.getRawValue();
  });
  protected readonly estadoFirma = computed(() => estadoFirma(this.firma(), this.respuestas()));

  protected readonly pacienteId = computed(() => this.current.paciente()?.id ?? null);
  protected readonly paciente = computed(() => {
    const p = this.current.paciente();
    if (!p) return null;
    return {
      nombre: fullName(p),
      fechaNacimiento: formatIsoDate(p.fechaNacimiento),
      edad: patientAge(p),
      ci:
        p.tipoDocumento === 'cedula'
          ? (p.numeroDocumento ?? '')
          : PATIENTS_TEXTS.documentTypes[p.tipoDocumento] +
            (p.numeroDocumento ? ` ${p.numeroDocumento}` : ''),
      profesion: p.profesion || HISTORIA_TEXTS.patient.notSpecified,
      celular: p.celular,
    };
  });
  /** "Santa Rosa, dd/mm/aaaa": la fecha de apertura, o la de hoy si aún no se guarda. */
  protected readonly lugarYFecha = computed(() =>
    HISTORIA_TEXTS.placeAndDate(
      this.ciudad(),
      formatIsoDate(this.historia()?.fechaApertura ?? todayIso()),
    ),
  );

  /** Firma subida que falta registrar (el registro falló). Se olvida si el paciente firma otra vez. */
  private subida: FirmaSubida | null = null;
  private readonly timers = new Map<WritableSignal<boolean>, ReturnType<typeof setTimeout>>();

  constructor() {
    effect(() => {
      const id = this.pacienteId();
      if (id) untracked(() => void this.load(id));
    });
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      this.dirty.set(this.form.dirty);
      if (this.form.dirty) {
        this.justSaved.set(false);
        // El conflicto sigue hasta recargar: guardar de nuevo volvería a chocar
        if (this.saveError() !== 'conflict') this.saveError.set(null);
      }
    });
    inject(DestroyRef).onDestroy(() => this.timers.forEach((timer) => clearTimeout(timer)));
  }

  hasUnsavedChanges(): boolean {
    return this.dirty();
  }

  protected onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.dirty()) event.preventDefault();
  }

  protected async load(pacienteId = this.pacienteId()): Promise<void> {
    if (!pacienteId) return;
    this.state.set('loading');
    try {
      const cargada = await this.service.load(pacienteId);
      this.historia.set(cargada.historia);
      this.firma.set(cargada.firma);
      this.ciudad.set(cargada.ciudad);
      this.reset(cargada.historia?.datos ?? historiaVacia());
      this.state.set('ready');
    } catch {
      this.state.set('error');
    }
  }

  /** Guarda la historia. Devuelve false si no se pudo (campos inválidos o sin conexión). */
  protected async save(): Promise<boolean> {
    if (this.saving()) return false;
    const pacienteId = this.pacienteId();
    if (!pacienteId) return false;
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.saveError.set('invalid');
      return false;
    }
    this.saving.set(true);
    this.saveError.set(null);
    try {
      const guardada = await this.service.save(
        pacienteId,
        this.historia(),
        this.form.getRawValue(),
      );
      this.historia.set(guardada);
      this.reset(guardada.datos);
      this.flash(this.justSaved);
      return true;
    } catch (error) {
      const kind = toAppError(error).kind;
      this.saveError.set(kind === 'conflict' || kind === 'offline' ? kind : 'failed');
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  /** La base copia los antecedentes guardados al firmar: si hay cambios, primero se guarda. */
  protected async openSignature(): Promise<void> {
    if (this.dirty() || !this.historia()) {
      if (!(await this.save())) return;
    }
    this.signatureError.set(null);
    this.subida = null;
    this.signing.set(true);
  }

  protected async onSigned(imagen: Blob): Promise<void> {
    const pacienteId = this.pacienteId();
    const clinicaId = this.auth.session()?.clinica.id;
    if (!pacienteId || !clinicaId || this.savingSignature()) return;
    this.savingSignature.set(true);
    this.signatureError.set(null);
    try {
      // Si la imagen ya se subió y falló el registro, se registra esa misma: no quedan imágenes sueltas
      this.subida ??= await this.service.uploadSignature(clinicaId, pacienteId, imagen);
      this.firma.set(await this.service.registerDeclaration(pacienteId, this.subida));
      this.subida = null;
      this.signing.set(false);
      this.flash(this.justSigned);
    } catch {
      this.signatureError.set(HISTORIA_TEXTS.declaracion.failed);
    } finally {
      this.savingSignature.set(false);
    }
  }

  /** El paciente cambió el trazo: la imagen subida ya no es la que firmó. */
  protected onSignatureChanged(): void {
    this.subida = null;
  }

  protected scrollTo(seccion: Seccion): void {
    document.getElementById(`historia-${seccion}`)?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'start',
    });
  }

  private reset(datos: DatosHistoria): void {
    this.form.reset(datos);
    this.dirty.set(false);
  }

  /** Muestra un aviso breve ("Guardado", "Declaración firmada"). */
  private flash(flag: WritableSignal<boolean>): void {
    flag.set(true);
    clearTimeout(this.timers.get(flag));
    this.timers.set(
      flag,
      setTimeout(() => flag.set(false), SAVED_MS),
    );
  }

  private controles(): Controles {
    const vacia = historiaVacia();
    const controles = Object.fromEntries(
      Object.entries(vacia).map(([clave, valor]) => [
        clave,
        new FormControl(valor, {
          nonNullable: typeof valor === 'string',
          validators: clave === 'totalDientes' ? entero0a52 : [],
        }),
      ]),
    );
    return controles as unknown as Controles;
  }
}
