import { Component, effect, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DemoNotice } from '../../shared/demo-notice/demo-notice';
import { AuthService } from '../auth/auth-service';
import { LOGIN_PATH } from '../auth/guards';
import { NAV_SECTIONS } from './navigation';
import { LAYOUT_TEXTS } from './texts';

/**
 * Marco de la app: aviso de demo arriba, navegación lateral en iPad y PC,
 * barra inferior en celular, y quién tiene la sesión abierta.
 */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, DemoNotice],
  templateUrl: './shell.html',
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly texts = LAYOUT_TEXTS;
  protected readonly sections = NAV_SECTIONS;
  protected readonly session = this.auth.session;

  constructor() {
    // Si la sesión se cierra o vence, vuelve a la pantalla de ingreso.
    effect(() => {
      if (!this.auth.isSignedIn()) void this.router.navigateByUrl(LOGIN_PATH);
    });
  }

  protected async signOut(): Promise<void> {
    await this.auth.signOut();
  }
}
