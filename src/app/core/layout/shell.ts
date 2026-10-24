import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NAV_SECTIONS } from './navigation';
import { LAYOUT_TEXTS } from './texts';

/**
 * Marco de la app: aviso de demo arriba, navegación lateral en iPad y PC,
 * barra inferior en celular.
 */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.html',
})
export class Shell {
  protected readonly texts = LAYOUT_TEXTS;
  protected readonly sections = NAV_SECTIONS;
}
