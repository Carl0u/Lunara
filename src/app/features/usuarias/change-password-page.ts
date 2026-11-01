import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { isAppError } from '../../core/app-error';
import { AuthService } from '../../core/auth/auth-service';
import { LOGIN_PATH } from '../../core/auth/guards';
import { meetsPasswordRules } from '../../core/auth/password-rules';
import { DemoNotice } from '../../shared/demo-notice/demo-notice';
import { PasswordFields } from '../../shared/password-fields/password-fields';
import { usuariasErrorMessage } from './error-message';
import { CAMBIO_TEXTS } from './texts';
import { UsuariasService } from './usuarias-service';

/**
 * Pantalla obligatoria al entrar con una contraseña temporal (usuaria nueva o restablecida): hasta
 * elegir la propia, la base no le muestra ningún dato (AM 5216: clave personal).
 */
@Component({
  selector: 'app-change-password-page',
  imports: [DemoNotice, PasswordFields],
  templateUrl: './change-password-page.html',
})
export class ChangePasswordPage {
  private readonly auth = inject(AuthService);
  private readonly service = inject(UsuariasService);
  private readonly router = inject(Router);

  protected readonly texts = CAMBIO_TEXTS;
  protected readonly pendiente = this.auth.pendingPasswordChange;
  protected readonly nueva = signal('');
  protected readonly repetida = signal('');
  protected readonly submitted = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async submit(): Promise<void> {
    if (this.saving()) return;
    this.submitted.set(true);
    this.error.set(null);
    if (this.nueva() !== this.repetida()) return;
    if (!meetsPasswordRules(this.nueva())) {
      this.error.set(CAMBIO_TEXTS.incomplete);
      return;
    }

    this.saving.set(true);
    try {
      await this.service.changePassword(this.nueva());
    } catch (error) {
      this.error.set(this.messageFor(error));
      this.saving.set(false);
      return;
    }
    // Auth cerró la sesión temporal: se entra de nuevo con la contraseña propia
    const result = await this.auth.signInAgain(this.nueva());
    if (result === 'ok') {
      await this.router.navigateByUrl('/');
    } else {
      await this.signOut();
    }
    this.saving.set(false);
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
    await this.router.navigateByUrl(LOGIN_PATH);
  }

  private messageFor(error: unknown): string {
    if (isAppError(error, 'rejected')) {
      if (error.detail === 'same-password') return CAMBIO_TEXTS.sameAsTemporary;
      if (error.detail === 'unauthorized') return CAMBIO_TEXTS.expired;
    }
    return usuariasErrorMessage(error);
  }
}
