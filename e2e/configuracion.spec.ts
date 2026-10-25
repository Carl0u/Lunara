import { expect, test, type Page } from '@playwright/test';
import { CLINICA_SEED, ingresar } from './datos-prueba';

const MIN_TOUCH_TARGET_PX = 44;

async function abrirConfiguracion(page: Page): Promise<void> {
  await ingresar(page, 'principal');
  await page.getByRole('navigation').getByRole('link', { name: 'Configuración' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Configuración' })).toBeVisible();
  await expect(page.getByLabel('Nombre comercial')).toHaveValue(CLINICA_SEED);
}

test('muestra los datos, el horario de D-034 y los servicios de la clínica', async ({
  page,
}, testInfo) => {
  await abrirConfiguracion(page);

  await expect(page.getByLabel('Ciudad')).toHaveValue('Santa Rosa');
  await expect(page.getByRole('switch', { name: 'Atiende Lunes' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByLabel('Abre Lunes')).toHaveValue('09:00');
  await expect(page.getByLabel('Cierra Lunes')).toHaveValue('17:30');
  await expect(page.getByRole('switch', { name: 'Pausa de almuerzo' })).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByLabel('Pausa de almuerzo: Desde')).toHaveValue('12:00');
  await expect(page.getByLabel('Pausa de almuerzo: Hasta')).toHaveValue('13:00');
  await expect(page.getByText('Ortodoncia convencional y especializada')).toBeVisible();

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  // El campo de archivo está oculto: lo que se toca es su etiqueta con aspecto de botón
  const controls = page.locator(
    'main button, main select, main input:not([type="file"]), main label:has(input[type="file"])',
  );
  for (const control of await controls.all()) {
    if (!(await control.isVisible())) continue;
    expect((await control.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
  }

  // El contenido se desplaza dentro de <main>: se captura cada sección por separado
  const sections = page.locator('main section');
  for (let i = 0; i < (await sections.count()); i++) {
    await sections.nth(i).screenshot({
      path: `test-results/capturas/${testInfo.project.name}-configuracion-${i + 1}.png`,
    });
  }
});

test('agrega un servicio y lo desactiva sin borrarlo', async ({ page }, testInfo) => {
  const nombre = `Servicio e2e ${testInfo.project.name} ${Date.now()}`;
  await abrirConfiguracion(page);

  await page.getByLabel('Nuevo servicio').fill(nombre);
  await page.getByRole('button', { name: 'Agregar' }).click();
  await expect(page.getByText(nombre)).toBeVisible();

  await page.getByRole('button', { name: `Desactivar ${nombre}` }).click();
  await expect(page.getByRole('button', { name: `Activar ${nombre}` })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('button', { name: `Activar ${nombre}` })).toBeVisible();
});

test.describe('cambios que se guardan (solo en escritorio, para no pisarse entre dispositivos)', () => {
  // Escritorio es el único proyecto Chromium que no es móvil
  test.skip(
    ({ browserName, isMobile }) => browserName !== 'chromium' || isMobile,
    'Modifica datos compartidos del seed',
  );

  test('guarda la dirección y persiste al recargar', async ({ page }) => {
    await abrirConfiguracion(page);
    const guardarDatos = page.getByRole('button', { name: 'Guardar' }).first();

    await page.getByLabel('Dirección').fill('Av. Prueba e2e 123');
    await guardarDatos.click();
    await expect(page.getByRole('status').filter({ hasText: 'Cambios guardados.' })).toBeVisible();

    await page.reload();
    await expect(page.getByLabel('Dirección')).toHaveValue('Av. Prueba e2e 123');

    await page.getByLabel('Dirección').fill('');
    await guardarDatos.click();
    await expect(page.getByRole('status').filter({ hasText: 'Cambios guardados.' })).toBeVisible();
  });

  test('guarda el horario, y no acepta un día que abre después de cerrar', async ({ page }) => {
    await abrirConfiguracion(page);
    const horario = page.getByRole('region', { name: 'Horario de atención' });
    const guardarHorario = horario.getByRole('button', { name: 'Guardar' });

    await page.getByLabel('Abre Lunes').selectOption('18:00');
    await guardarHorario.click();
    await expect(horario.getByRole('alert')).toHaveText(
      'Lunes: la hora de apertura debe ser anterior a la de cierre.',
    );
    await page.getByLabel('Abre Lunes').selectOption('09:00');

    await page.getByRole('switch', { name: 'Atiende Domingo' }).click();
    await page.getByLabel('Cierra Domingo').selectOption('13:00');
    await guardarHorario.click();
    await expect(horario.getByRole('status')).toHaveText('Cambios guardados.');

    await page.reload();
    await expect(page.getByRole('switch', { name: 'Atiende Domingo' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByLabel('Cierra Domingo')).toHaveValue('13:00');

    await page.getByRole('switch', { name: 'Atiende Domingo' }).click();
    await guardarHorario.click();
    await expect(horario.getByRole('status')).toHaveText('Cambios guardados.');
  });

  test('sube el logo de la clínica y lo muestra', async ({ page }) => {
    await abrirConfiguracion(page);

    await page.locator('input[type="file"]').setInputFiles('public/icons/icon-192x192.png');

    await expect(page.getByRole('status').filter({ hasText: 'Logo actualizado.' })).toBeVisible();
    await expect(page.getByRole('img', { name: 'Logo' })).toBeVisible();
  });
});
