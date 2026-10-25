import { expect, test, type Page } from '@playwright/test';
import { ingresar, SALUDO } from './datos-prueba';

const DEMO_NOTICE = 'Datos de prueba, no ingresar pacientes reales';
const MIN_TOUCH_TARGET_PX = 44;

const SECTIONS = [
  { path: '/', slug: 'inicio', name: 'Panel del día', heading: SALUDO },
  { path: '/agenda', slug: 'agenda', name: 'Agenda', heading: 'Agenda' },
  { path: '/pacientes', slug: 'pacientes', name: 'Pacientes', heading: 'Pacientes' },
  {
    path: '/configuracion',
    slug: 'configuracion-esqueleto',
    name: 'Configuración',
    heading: 'Configuración',
  },
];

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

for (const section of SECTIONS) {
  test(`${section.name}: aviso visible, sin scroll horizontal ni errores`, async ({
    page,
  }, testInfo) => {
    const errors = collectErrors(page);
    await ingresar(page, 'principal');
    await page.goto(section.path);

    await expect(page.getByRole('heading', { level: 1, name: section.heading })).toBeVisible();
    await expect(page.getByRole('note')).toHaveText(DEMO_NOTICE);
    await expect(page.locator('html')).toHaveAttribute('lang', 'es-EC');

    const horizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(horizontalOverflow).toBeLessThanOrEqual(0);

    const links = page.getByRole('navigation').getByRole('link');
    await expect(links).toHaveCount(SECTIONS.length);
    for (const link of await links.all()) {
      await expect(link).toBeInViewport();
      const box = await link.boundingBox();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
    }

    await page.screenshot({
      path: `test-results/capturas/${testInfo.project.name}-${section.slug}.png`,
      fullPage: true,
    });
    expect(errors).toEqual([]);
  });
}

test('cambia de sección con un toque y marca la sección activa', async ({ page }) => {
  await ingresar(page, 'principal');
  const nav = page.getByRole('navigation');

  await nav.getByRole('link', { name: 'Agenda' }).click();

  await expect(page).toHaveURL(/\/agenda$/);
  await expect(page).toHaveTitle('Agenda · Lunara');
  await expect(nav.getByRole('link', { name: 'Agenda' })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Inicio' })).not.toHaveAttribute('aria-current');
});

test('el Panel del día lleva a registrar y a buscar pacientes en un toque', async ({ page }) => {
  await ingresar(page, 'principal');
  const atajos = page.getByRole('list', { name: 'Accesos rápidos' });

  await atajos.getByRole('link', { name: /Nuevo paciente/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Nuevo paciente' })).toBeVisible();

  await page.goto('/');
  await atajos.getByRole('link', { name: /Buscar paciente/ }).click();
  await expect(page.getByLabel('Buscar paciente')).toBeVisible();
});
