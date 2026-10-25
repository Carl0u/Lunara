import { Routes } from '@angular/router';
import { signedInGuard, signedOutGuard } from './core/auth/guards';
import { AUTH_TEXTS } from './core/auth/texts';
import { Shell } from './core/layout/shell';
import { LAYOUT_TEXTS, pageTitle } from './core/layout/texts';

const loadPlaceholder = () =>
  import('./shared/section-placeholder/section-placeholder').then((m) => m.SectionPlaceholder);

export const routes: Routes = [
  {
    path: 'ingresar',
    title: pageTitle(AUTH_TEXTS.title),
    canActivate: [signedOutGuard],
    loadComponent: () => import('./core/auth/login-page').then((m) => m.LoginPage),
  },
  {
    path: '',
    component: Shell,
    canActivate: [signedInGuard],
    children: [
      {
        path: '',
        title: pageTitle(LAYOUT_TEXTS.headings.dailyDashboard),
        loadComponent: loadPlaceholder,
        data: { heading: LAYOUT_TEXTS.headings.dailyDashboard },
      },
      {
        path: 'agenda',
        title: pageTitle(LAYOUT_TEXTS.headings.agenda),
        loadComponent: loadPlaceholder,
        data: { heading: LAYOUT_TEXTS.headings.agenda },
      },
      {
        path: 'pacientes',
        title: pageTitle(LAYOUT_TEXTS.headings.patients),
        loadComponent: loadPlaceholder,
        data: { heading: LAYOUT_TEXTS.headings.patients },
      },
      {
        path: 'configuracion',
        title: pageTitle(LAYOUT_TEXTS.nav.settings),
        loadComponent: () =>
          import('./features/configuracion/settings-page').then((m) => m.SettingsPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
