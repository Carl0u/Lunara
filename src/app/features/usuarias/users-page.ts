import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { isValidUsername, normalizeUsername } from '../../core/auth/username';
import { usuariasErrorMessage } from './error-message';
import type { UsuariaClinica } from './models';
import { USUARIAS_TEXTS } from './texts';
import { UsuariasService } from './usuarias-service';

const MAX_NAME_LENGTH = 80;

interface Temporal {
  readonly nombre: string;
  readonly nombreUsuario: string;
  readonly clave: string;
}

interface Confirmacion {
  readonly id: string;
  readonly accion: 'reset' | 'deactivate';
}

/**
 * Configuración → Usuarias (D-032): cualquiera de las dos crea usuarias, restablece contraseñas y
 * desactiva o reactiva cuentas. Nadie se desactiva a sí misma ni a la propietaria. Las contraseñas
 * temporales se muestran una sola vez.
 */
@Component({
  selector: 'app-users-page',
  imports: [RouterLink],
  templateUrl: './users-page.html',
})
export class UsersPage implements OnInit {
  private readonly service = inject(UsuariasService);
  private readonly injector = inject(Injector);
  private readonly auth = inject(AuthService);

  protected readonly texts = USUARIAS_TEXTS;
  protected readonly miId = computed(() => this.auth.session()?.usuario.id ?? null);
  protected readonly state = signal<'loading' | 'error' | 'ready'>('loading');
  protected readonly usuarias = signal<readonly UsuariaClinica[]>([]);

  protected readonly formOpen = signal(false);
  protected readonly nombre = signal('');
  protected readonly nombreUsuario = signal('');
  protected readonly submitted = signal(false);
  protected readonly creating = signal(false);
  protected readonly formError = signal<string | null>(null);
  protected readonly nameError = computed(() => {
    if (!this.submitted()) return null;
    const nombre = this.nombre().trim();
    if (!nombre) return USUARIAS_TEXTS.form.nameRequired;
    return nombre.length > MAX_NAME_LENGTH ? USUARIAS_TEXTS.form.nameTooLong : null;
  });
  protected readonly usernameError = computed(() =>
    this.submitted() && !isValidUsername(normalizeUsername(this.nombreUsuario()))
      ? USUARIAS_TEXTS.form.usernameInvalid
      : null,
  );

  protected readonly temporal = signal<Temporal | null>(null);
  protected readonly copied = signal(false);
  protected readonly confirming = signal<Confirmacion | null>(null);
  /** Usuaria con un cambio en curso: sus botones se desactivan contra el doble toque. */
  protected readonly workingId = signal<string | null>(null);
  protected readonly rowError = signal<{ id: string; message: string } | null>(null);
  protected readonly done = signal<string | null>(null);

  private readonly temporalTitle = viewChild<ElementRef<HTMLElement>>('temporalTitle');
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  ngOnInit(): void {
    void this.load();
  }

  protected async load(): Promise<void> {
    if (this.state() !== 'ready') this.state.set('loading');
    try {
      this.usuarias.set(await this.service.list());
      this.state.set('ready');
    } catch {
      this.state.set('error');
    }
  }

  protected openForm(): void {
    this.formOpen.set(true);
    this.temporal.set(null);
    this.done.set(null);
    this.focusLater(this.nameInput);
  }

  protected closeForm(): void {
    this.formOpen.set(false);
    this.nombre.set('');
    this.nombreUsuario.set('');
    this.submitted.set(false);
    this.formError.set(null);
  }

  protected async create(): Promise<void> {
    if (this.creating()) return;
    this.submitted.set(true);
    this.formError.set(null);
    if (this.nameError() || this.usernameError()) return;

    const nombre = this.nombre().trim();
    const nombreUsuario = normalizeUsername(this.nombreUsuario());
    this.creating.set(true);
    try {
      const clave = await this.service.create(nombreUsuario, nombre);
      this.closeForm();
      this.showTemporal({ nombre, nombreUsuario, clave });
      await this.load();
    } catch (error) {
      this.formError.set(usuariasErrorMessage(error));
    } finally {
      this.creating.set(false);
    }
  }

  protected ask(usuaria: UsuariaClinica, accion: Confirmacion['accion']): void {
    this.confirming.set({ id: usuaria.id, accion });
    this.rowError.set(null);
    this.done.set(null);
  }

  protected async confirm(usuaria: UsuariaClinica): Promise<void> {
    const pedido = this.confirming();
    if (!pedido || pedido.id !== usuaria.id) return;
    if (pedido.accion === 'reset') {
      await this.run(usuaria, async () => {
        const clave = await this.service.resetPassword(usuaria.id);
        this.showTemporal({ nombre: usuaria.nombre, nombreUsuario: usuaria.nombreUsuario, clave });
      });
    } else {
      await this.setActive(usuaria, false);
    }
  }

  protected async setActive(usuaria: UsuariaClinica, activo: boolean): Promise<void> {
    await this.run(usuaria, async () => {
      await this.service.setActive(usuaria.id, activo);
      this.done.set(
        activo
          ? USUARIAS_TEXTS.done.reactivated(usuaria.nombre)
          : USUARIAS_TEXTS.done.deactivated(usuaria.nombre),
      );
    });
  }

  protected closeTemporal(): void {
    this.temporal.set(null);
    this.copied.set(false);
  }

  protected async copy(clave: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(clave);
      this.copied.set(true);
    } catch {
      // Sin permiso para el portapapeles: la contraseña sigue a la vista para dictarla
      this.copied.set(false);
    }
  }

  private async run(usuaria: UsuariaClinica, change: () => Promise<void>): Promise<void> {
    if (this.workingId()) return;
    this.workingId.set(usuaria.id);
    this.rowError.set(null);
    try {
      await change();
      this.confirming.set(null);
      await this.load();
    } catch (error) {
      this.rowError.set({ id: usuaria.id, message: usuariasErrorMessage(error) });
    } finally {
      this.workingId.set(null);
    }
  }

  private showTemporal(temporal: Temporal): void {
    this.copied.set(false);
    this.temporal.set(temporal);
    this.focusLater(this.temporalTitle);
  }

  /** Lleva el foco al elemento cuando ya está en pantalla (lector de pantalla y teclado). */
  private focusLater(target: () => ElementRef<HTMLElement> | undefined): void {
    afterNextRender(() => target()?.nativeElement.focus(), { injector: this.injector });
  }

  protected valueOf(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
