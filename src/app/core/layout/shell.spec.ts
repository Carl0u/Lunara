import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { DEMO_NOTICE_TEXTS } from '../../shared/demo-notice/texts';
import { AuthService } from '../auth/auth-service';
import { FAKE_SESSION, fakeAuthService } from '../auth/testing';
import { Shell } from './shell';
import { LAYOUT_TEXTS } from './texts';

describe('Shell', () => {
  async function render() {
    const auth = fakeAuthService();
    TestBed.configureTestingModule({
      imports: [Shell],
      providers: [
        provideRouter([{ path: 'ingresar', children: [] }]),
        { provide: AuthService, useValue: auth },
      ],
    });
    const fixture = TestBed.createComponent(Shell);
    await fixture.whenStable();
    return { auth, fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('muestra siempre el aviso de datos de prueba', async () => {
    const { element } = await render();
    expect(element.querySelector('[role="note"]')?.textContent?.trim()).toBe(
      DEMO_NOTICE_TEXTS.notice,
    );
  });

  it('enlaza las secciones de la demo', async () => {
    const { element } = await render();
    const links = Array.from(element.querySelectorAll('nav a'));
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/',
      '/agenda',
      '/pacientes',
      '/configuracion',
    ]);
    expect(links.map((link) => link.textContent?.trim())).toEqual([
      LAYOUT_TEXTS.nav.home,
      LAYOUT_TEXTS.nav.agenda,
      LAYOUT_TEXTS.nav.patients,
      LAYOUT_TEXTS.nav.settings,
    ]);
  });

  it('muestra quién tiene la sesión abierta y en qué clínica', async () => {
    const { element } = await render();
    const header = element.querySelector('header')?.textContent ?? '';
    expect(header).toContain(FAKE_SESSION.usuario.nombre);
    expect(header).toContain(FAKE_SESSION.clinica.nombreComercial);
  });

  it('cierra la sesión con un toque y vuelve a la pantalla de ingreso', async () => {
    const { auth, element, fixture } = await render();
    element.querySelector<HTMLButtonElement>('header button')?.click();
    await fixture.whenStable();
    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(element.querySelector('header')).toBeNull();
    expect(TestBed.inject(Router).url).toBe('/ingresar');
  });
});
