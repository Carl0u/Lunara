import { Routes } from '@angular/router';
import { pendingPasswordChangeGuard, signedInGuard, signedOutGuard } from './core/auth/guards';
import { AUTH_TEXTS } from './core/auth/texts';
import { Shell } from './core/layout/shell';
import { LAYOUT_TEXTS, pageTitle } from './core/layout/texts';
import { AUDITORIA_TEXTS } from './features/auditoria/texts';
import { PATIENTS_TEXTS } from './features/pacientes/texts';
import { CAMBIO_TEXTS, CUENTA_TEXTS, USUARIAS_TEXTS } from './features/usuarias/texts';
import { unsavedChangesGuard } from './shared/unsaved-changes';

const loadPlaceholder = () =>
  import('./shared/section-placeholder/section-placeholder').then((m) => m.SectionPlaceholder);
const loadPatientForm = () =>
  import('./features/pacientes/patient-form-page').then((m) => m.PatientFormPage);

export const routes: Routes = [
  {
    path: 'ingresar',
    title: pageTitle(AUTH_TEXTS.title),
    canActivate: [signedOutGuard],
    loadComponent: () => import('./core/auth/login-page').then((m) => m.LoginPage),
  },
  {
    // Fuera del marco: con una contraseña temporal no se ve nada más hasta cambiarla
    path: 'cambiar-contrasena',
    title: pageTitle(CAMBIO_TEXTS.title),
    canActivate: [pendingPasswordChangeGuard],
    loadComponent: () =>
      import('./features/usuarias/change-password-page').then((m) => m.ChangePasswordPage),
  },
  {
    path: '',
    component: Shell,
    canActivate: [signedInGuard],
    children: [
      {
        path: '',
        title: pageTitle(LAYOUT_TEXTS.headings.dailyDashboard),
        loadComponent: () =>
          import('./features/reportes/daily-panel-page').then((m) => m.DailyPanelPage),
      },
      {
        path: 'agenda',
        title: pageTitle(LAYOUT_TEXTS.headings.agenda),
        loadComponent: loadPlaceholder,
        data: { heading: LAYOUT_TEXTS.headings.agenda },
      },
      {
        path: 'pacientes',
        children: [
          {
            path: '',
            title: pageTitle(LAYOUT_TEXTS.headings.patients),
            loadComponent: () =>
              import('./features/pacientes/patients-page').then((m) => m.PatientsPage),
          },
          {
            path: 'nuevo',
            title: pageTitle(PATIENTS_TEXTS.form.titleNew),
            loadComponent: loadPatientForm,
          },
          {
            path: ':id/editar',
            title: pageTitle(PATIENTS_TEXTS.form.titleEdit),
            loadComponent: loadPatientForm,
          },
          {
            // Título genérico: el nombre del paciente no va en la pestaña ni en el historial
            path: ':id',
            title: pageTitle(PATIENTS_TEXTS.detail.title),
            loadComponent: () =>
              import('./features/pacientes/patient-page').then((m) => m.PatientPage),
            children: [
              {
                path: '',
                loadComponent: () =>
                  import('./features/pacientes/patient-data-tab').then((m) => m.PatientDataTab),
              },
              { path: 'citas', loadComponent: loadPlaceholder },
              {
                path: 'historia',
                canDeactivate: [unsavedChangesGuard],
                loadComponent: () =>
                  import('./features/historia-clinica/historia-page').then((m) => m.HistoriaPage),
              },
              { path: 'evoluciones', loadComponent: loadPlaceholder },
            ],
          },
        ],
      },
      {
        path: 'configuracion',
        title: pageTitle(LAYOUT_TEXTS.nav.settings),
        loadComponent: () =>
          import('./features/configuracion/settings-page').then((m) => m.SettingsPage),
      },
      {
        path: 'configuracion/actividad',
        title: pageTitle(AUDITORIA_TEXTS.heading),
        loadComponent: () =>
          import('./features/auditoria/activity-page').then((m) => m.ActivityPage),
      },
      {
        path: 'configuracion/usuarias',
        title: pageTitle(USUARIAS_TEXTS.heading),
        loadComponent: () => import('./features/usuarias/users-page').then((m) => m.UsersPage),
      },
      {
        path: 'mi-cuenta',
        title: pageTitle(CUENTA_TEXTS.title),
        loadComponent: () => import('./features/usuarias/account-page').then((m) => m.AccountPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
