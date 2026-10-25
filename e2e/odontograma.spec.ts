import { expect, test, type Page } from '@playwright/test';
import { ingresar, registrarPaciente } from './datos-prueba';

const ROJO = '#dc2626';
const AZUL = '#2563eb';
const MIN_TOUCH_TARGET_PX = 44;

/** Cada prueba usa su propio paciente para que los dispositivos no se pisen las marcas. */
async function abrirOdontograma(page: Page, etiqueta: string): Promise<void> {
  await ingresar(page, 'principal');
  await registrarPaciente(page, etiqueta);
  await page.getByRole('navigation', { name: 'Secciones del paciente' }).getByRole('link', { name: 'Historia clínica' }).click();
  await expect(page.getByRole('heading', { name: 'Odontograma', exact: true })).toBeVisible();
  await expect(page.locator('[data-diente]')).toHaveCount(52);
}

const diente = (page: Page, n: number) => page.locator(`[data-diente="${n}"]`);
const cara = (page: Page, n: number, nombre: string) => diente(page, n).locator(`path[data-cara="${nombre}"]`);
const panel = (page: Page) => page.getByRole('dialog');
const opcion = (page: Page, id: string) => panel(page).locator(`[data-opcion="${id}"]`);

test('marca caries (rojo), obturación (azul), extracción indicada y corona, cada una en 3 toques o menos', async ({
  page,
}, testInfo) => {
  await abrirOdontograma(page, 'Odontograma');

  // Caries: diente → cara → símbolo (3 toques)
  await diente(page, 16).click();
  await panel(page).getByRole('button', { name: 'Cara oclusal o incisal' }).click();
  await opcion(page, 'caries').click();
  await expect(cara(page, 16, 'oclusal')).toHaveAttribute('fill', ROJO);
  await expect(page.getByRole('status').filter({ hasText: 'Caries en 16 (O).' })).toBeVisible();
  await page.screenshot({ path: `test-results/capturas/${testInfo.project.name}-odontograma-panel.png` });
  await panel(page).getByRole('button', { name: 'Listo' }).click();

  // Obturación: diente → cara → símbolo (3 toques)
  await diente(page, 26).click();
  await panel(page).getByRole('button', { name: 'Cara mesial' }).click();
  await opcion(page, 'obturado').click();
  await expect(cara(page, 26, 'mesial')).toHaveAttribute('fill', AZUL);
  await panel(page).getByRole('button', { name: 'Listo' }).click();

  // Extracción indicada: diente → símbolo (2 toques)
  await diente(page, 38).click();
  await opcion(page, 'extraccion_indicada').click();
  await panel(page).getByRole('button', { name: 'Listo' }).click();
  await expect(diente(page, 38).locator(`g[stroke="${ROJO}"]`)).toHaveCount(1);

  // Corona indicada: diente → símbolo (2 toques)
  await diente(page, 46).click();
  await opcion(page, 'corona-por_hacer').click();
  await panel(page).getByRole('button', { name: 'Listo' }).click();
  await expect(diente(page, 46).locator(`g[stroke="${ROJO}"] rect`)).toHaveCount(1);

  // La arcada superior aparece completa (D-037) y todo persiste al recargar
  await expect(diente(page, 18)).toBeVisible();
  await expect(diente(page, 28)).toBeAttached();
  await page.reload();
  await expect(cara(page, 16, 'oclusal')).toHaveAttribute('fill', ROJO);
  await expect(cara(page, 26, 'mesial')).toHaveAttribute('fill', AZUL);
  await expect(diente(page, 38)).toHaveAttribute('aria-label', /Extracción indicada/);
  await expect(diente(page, 46)).toHaveAttribute('aria-label', /Corona \(por hacer\)/);

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await page.locator('[data-testid="odontograma-scroll"]').screenshot({
    path: `test-results/capturas/${testInfo.project.name}-odontograma.png`,
  });
});

test('varias caras a la vez (MOD), deshacer y anular sin borrar', async ({ page }) => {
  await abrirOdontograma(page, 'Odontograma MOD');

  await diente(page, 36).click();
  for (const nombre of ['Cara mesial', 'Cara oclusal o incisal', 'Cara distal']) {
    await panel(page).getByRole('button', { name: nombre }).click();
  }
  await expect(panel(page).getByTestId('caras-elegidas')).toHaveText('Caras: M · O · D');
  await opcion(page, 'caries').click();
  for (const nombre of ['mesial', 'oclusal', 'distal']) {
    await expect(cara(page, 36, nombre)).toHaveAttribute('fill', ROJO);
  }

  // Deshacer: las tres caras vuelven a quedar limpias
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(cara(page, 36, 'mesial')).toHaveAttribute('fill', '#ffffff');
  await expect(panel(page).getByText('Este diente no tiene marcas.')).toBeVisible();

  // Anular una marca desde la lista del diente
  await opcion(page, 'endodoncia-realizado').click();
  await panel(page).getByRole('button', { name: /^Anular Endodoncia/ }).click();
  await expect(panel(page).getByText('Este diente no tiene marcas.')).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Anulado: Endodoncia (realizado).' })).toBeVisible();
});

test('prótesis fija: pilar inicial → símbolo → pilar final, en la misma fila', async ({ page }) => {
  await abrirOdontograma(page, 'Odontograma prótesis');

  await diente(page, 14).click();
  await opcion(page, 'protesis_fija-por_hacer').click();
  await expect(page.getByText('Prótesis fija: toca el diente final (desde el 14).')).toBeVisible();

  // Otra fila no vale
  await diente(page, 46).click();
  await expect(page.getByText('El diente final tiene que estar en la misma fila.')).toBeVisible();

  await diente(page, 16).click();
  await expect(page.getByTestId('protesis')).toHaveCount(1);
  await expect(diente(page, 15)).toHaveAttribute('aria-label', /Prótesis fija \(por hacer\) 14–16/);
});

test('el panel del diente es táctil: botones de 44 px o más y sin scroll horizontal', async ({ page }) => {
  await abrirOdontograma(page, 'Odontograma táctil');
  await diente(page, 21).click();

  for (const boton of await panel(page).getByRole('button').all()) {
    if (!(await boton.isVisible())) continue;
    expect((await boton.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
