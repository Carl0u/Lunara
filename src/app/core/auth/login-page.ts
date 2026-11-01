import { Component, computed, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DemoNotice } from '../../shared/demo-notice/demo-notice';
import { AuthService, type SignInResult } from './auth-service';
import { CHANGE_PASSWORD_PATH } from './guards';
import { AUTH_TEXTS } from './texts';

type LoginError = Exclude<SignInResult, 'ok' | 'must-change-password'> | 'missing-fields';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, DemoNotice],
  templateUrl: './login-page.html',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly texts = AUTH_TEXTS;
  protected readonly form = inject(NonNullableFormBuilder).group({ username: '', password: '' });
  protected readonly submitting = signal(false);
  private readonly error = signal<LoginError | null>(null);
  protected readonly errorMessage = computed(() => {
    const error = this.error();
    return error ? AUTH_TEXTS.errors[error] : null;
  });
  protected readonly submitLabel = computed(() =>
    this.submitting() ? AUTH_TEXTS.submitting : AUTH_TEXTS.submit,
  );

  protected async submit(): Promise<void> {
    // Evita el doble toque mientras se espera la respuesta
    if (this.submitting()) return;

    const { username, password } = this.form.getRawValue();
    if (!username.trim() || !password) {
      this.error.set('missing-fields');
      return;
    }

    this.submitting.set(true);
    this.error.set(null);
    try {
      const result = await this.auth.signIn(username, password);
      if (result === 'ok') {
        await this.router.navigateByUrl('/');
      } else if (result === 'must-change-password') {
        await this.router.navigateByUrl(CHANGE_PASSWORD_PATH);
      } else {
        this.error.set(result);
      }
    } finally {
      this.submitting.set(false);
    }
  }
}
