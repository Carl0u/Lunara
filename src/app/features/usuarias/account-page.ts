import { Component, computed, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth-service';
import { meetsPasswordRules } from '../../core/auth/password-rules';
import { PasswordFields } from '../../shared/password-fields/password-fields';
import { usuariasErrorMessage } from './error-message';
import { CUENTA_TEXTS } from './texts';
import { UsuariasService } from './usuarias-service';

const MAX_NAME_LENGTH = 80;

/** Mi cuenta: cada usuaria cambia su nombre visible y su contraseña (D-032, AM 5216). */
@Component({
  selector: 'app-account-page',
  imports: [PasswordFields],
  templateUrl: './account-page.html',
})
export class AccountPage {
  private readonly auth = inject(AuthService);
  private readonly service = inject(UsuariasService);

  protected readonly texts = CUENTA_TEXTS;
  protected readonly usuario = computed(() => this.auth.session()?.usuario ?? null);

  protected readonly nombre = signal(this.usuario()?.nombre ?? '');
  protected readonly nameSubmitted = signal(false);
  protected readonly savingName = signal(false);
  protected readonly nameSaved = signal(false);
  protected readonly nameServerError = signal<string | null>(null);
  protected readonly nameError = computed(() => {
    if (!this.nameSubmitted()) return null;
    const nombre = this.nombre().trim();
    if (!nombre) return CUENTA_TEXTS.name.required;
    return nombre.length > MAX_NAME_LENGTH ? CUENTA_TEXTS.name.tooLong : null;
  });

  protected readonly actual = signal('');
  protected readonly nueva = signal('');
  protected readonly repetida = signal('');
  protected readonly passwordSubmitted = signal(false);
  protected readonly changingPassword = signal(false);
  protected readonly passwordChanged = signal(false);
  protected readonly passwordError = signal<string | null>(null);
  protected readonly currentMissing = computed(() => this.passwordSubmitted() && !this.actual());

  protected async saveName(): Promise<void> {
    if (this.savingName()) return;
    this.nameSubmitted.set(true);
    this.nameSaved.set(false);
    this.nameServerError.set(null);
    if (this.nameError()) return;

    const nombre = this.nombre().trim();
    this.savingName.set(true);
    try {
      await this.service.rename(nombre);
      this.auth.updateUserName(nombre);
      this.nombre.set(nombre);
      this.nameSubmitted.set(false);
      this.nameSaved.set(true);
    } catch (error) {
      this.nameServerError.set(usuariasErrorMessage(error));
    } finally {
      this.savingName.set(false);
    }
  }

  protected async changePassword(): Promise<void> {
    if (this.changingPassword()) return;
    this.passwordSubmitted.set(true);
    this.passwordChanged.set(false);
    this.passwordError.set(null);
    if (!this.actual() || this.nueva() !== this.repetida()) return;
    if (!meetsPasswordRules(this.nueva())) {
      this.passwordError.set(CUENTA_TEXTS.password.incomplete);
      return;
    }

    this.changingPassword.set(true);
    try {
      await this.service.changePassword(this.nueva(), this.actual());
    } catch (error) {
      this.passwordError.set(usuariasErrorMessage(error));
      this.changingPassword.set(false);
      return;
    }
    // Auth cerró todas las sesiones, también esta: se vuelve a entrar con la nueva. Si no se puede,
    // la sesión se cierra y el marco lleva a la pantalla de ingreso.
    const result = await this.auth.signInAgain(this.nueva());
    if (result !== 'ok') {
      await this.auth.signOut();
      return;
    }
    this.actual.set('');
    this.nueva.set('');
    this.repetida.set('');
    this.passwordSubmitted.set(false);
    this.passwordChanged.set(true);
    this.changingPassword.set(false);
  }

  protected valueOf(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }
}
