import { Routes } from '@angular/router';
import { Shell } from './core/layout/shell';
import { LAYOUT_TEXTS, pageTitle } from './core/layout/texts';

const loadPlaceholder = () =>
  import('./shared/section-placeholder/section-placeholder').then((m) => m.SectionPlaceholder);

export const routes: Routes = [
  {
    path: '',
    component: Shell,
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
    ],
  },
  { path: '**', redirectTo: '' },
];
