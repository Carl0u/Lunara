import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Shell } from './shell';
import { LAYOUT_TEXTS } from './texts';

describe('Shell', () => {
  async function render(): Promise<HTMLElement> {
    TestBed.configureTestingModule({ imports: [Shell], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(Shell);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('muestra siempre el aviso de datos de prueba', async () => {
    const element = await render();
    expect(element.querySelector('[role="note"]')?.textContent?.trim()).toBe(
      LAYOUT_TEXTS.demoNotice,
    );
  });

  it('enlaza las secciones de la demo', async () => {
    const element = await render();
    const links = Array.from(element.querySelectorAll('nav a'));
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/agenda', '/pacientes']);
    expect(links.map((link) => link.textContent?.trim())).toEqual([
      LAYOUT_TEXTS.nav.home,
      LAYOUT_TEXTS.nav.agenda,
      LAYOUT_TEXTS.nav.patients,
    ]);
  });
});
