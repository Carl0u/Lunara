import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth-service';
import { greetingFor, hourInEcuador } from './greeting';
import { DAILY_PANEL_TEXTS } from './texts';

/**
 * Inicio de la app. Por ahora es una bienvenida con accesos rápidos; en T9 se agregan las citas
 * del día (RF-42), sin datos inventados mientras tanto.
 */
@Component({
  selector: 'app-daily-panel-page',
  imports: [DatePipe, RouterLink],
  templateUrl: './daily-panel-page.html',
})
export class DailyPanelPage {
  private readonly auth = inject(AuthService);

  protected readonly texts = DAILY_PANEL_TEXTS;
  protected readonly today = new Date();
  private readonly saludo = DAILY_PANEL_TEXTS.greetings[greetingFor(hourInEcuador(this.today))];
  protected readonly heading = computed(() => {
    const nombre = this.auth.session()?.usuario.nombre;
    return nombre ? DAILY_PANEL_TEXTS.greeting(this.saludo, nombre) : this.saludo;
  });
}
