import { LAYOUT_TEXTS } from './texts';

export type NavIcon = 'home' | 'calendar' | 'users';

export interface NavSection {
  /** Ruta absoluta del enlace. */
  readonly link: string;
  readonly label: string;
  readonly icon: NavIcon;
}

export const NAV_SECTIONS: readonly NavSection[] = [
  { link: '/', label: LAYOUT_TEXTS.nav.home, icon: 'home' },
  { link: '/agenda', label: LAYOUT_TEXTS.nav.agenda, icon: 'calendar' },
  { link: '/pacientes', label: LAYOUT_TEXTS.nav.patients, icon: 'users' },
];
