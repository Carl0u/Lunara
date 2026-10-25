import { expect, test, type Page } from '@playwright/test';
import { ingresar, registrarPaciente } from './datos-prueba';

const ROJO = '#dc2626';
const AZUL = '#2563eb';
const MIN_TOUCH_TARGET_PX = 44;

/** Cada prueba usa su propio paciente para que los dispositivos no se pisen las marcas. */
async function abrirOdontograma(page: Page, etiqueta: string): Promise<void> {
  await ingresar(page, 'principal');
  await registrarPaciente(page, etiqueta);
  await page
    .getByRole('navigation', { name: 'Secciones del paciente' })
    .getByRole('link', { name: 'Historia clínica' })
    .click();
  await expect(page.getByRole('heading', { name: 'Odontograma', exact: true })).toBeVisible();
  await expect(page.locator('[data-diente]')).toHaveCount(52);
}

const diente = (page: Page, n: number) => page.locator(`[data-diente="${n}"]`);
const cara = (page: Page, n: number, nombre: string) =>
  diente(page, n).locator(`path[data-cara="${nombre}"]`);
/** Acoplado (región) desde 1024 px de ancho; hoja modal (diálogo) en celular e iPad vertical. */
const panel = (page: Page) => page.getByTestId('panel-diente');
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
  await page.screenshot({
    path: `test-results/capturas/${testInfo.project.name}-odontograma-panel.png`,
  });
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

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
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
  await panel(page)
    .getByRole('button', { name: /^Anular Endodoncia/ })
    .click();
  await expect(panel(page).getByText('Este diente no tiene marcas.')).toBeVisible();
  await expect(
    page.getByRole('status').filter({ hasText: 'Anulado: Endodoncia (realizado) en 36.' }),
  ).toBeVisible();
});

test.describe('panel acoplado (iPad horizontal y PC, D-059)', () => {
  test.skip(
    ({ viewport }) => (viewport?.width ?? 0) < 1024,
    'Por debajo de 1024 px el panel es una hoja',
  );

  test('sin velo: tocar otro diente cambia el panel sin pasar por "Listo"', async ({
    page,
    viewport,
  }, testInfo) => {
    await abrirOdontograma(page, 'Odontograma acoplado');

    await diente(page, 16).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(panel(page).getByRole('heading', { name: 'Diente 16' })).toBeFocused();
    await expect(diente(page, 18)).toBeInViewport();
    if ((viewport?.height ?? 0) >= 800) {
      // En el iPad horizontal el odontograma completo queda por encima del panel acoplado
      await page.waitForTimeout(600);
      const fondoDelOdontograma = (await diente(page, 38).boundingBox())?.y ?? 0;
      const altoDiente = (await diente(page, 38).boundingBox())?.height ?? 0;
      const techoDelPanel = (await panel(page).boundingBox())?.y ?? 0;
      expect(fondoDelOdontograma + altoDiente).toBeLessThanOrEqual(techoDelPanel);
    }
    await page.screenshot({
      path: `test-results/capturas/${testInfo.project.name}-odontograma-acoplado.png`,
    });

    await diente(page, 26).click();
    await expect(panel(page).getByRole('heading', { name: 'Diente 26' })).toBeVisible();
    await panel(page).getByRole('button', { name: 'Cara mesial' }).click();
    await opcion(page, 'obturado').click();
    // La marca se ve en el dibujo al instante, con el panel abierto
    await expect(cara(page, 26, 'mesial')).toHaveAttribute('fill', AZUL);
  });
});

test('anchos intermedios (iPad vertical a horizontal): la página no se desborda y los dientes miden 44 px o más', async ({
  page,
  browserName,
  isMobile,
}) => {
  test.skip(
    browserName !== 'chromium' || isMobile,
    'Recorre los anchos desde el proyecto de escritorio',
  );
  await abrirOdontograma(page, 'Odontograma anchos');

  for (const width of [768, 834, 1024, 1194]) {
    await page.setViewportSize({ width, height: 1024 });
    await expect(diente(page, 16)).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, `desbordamiento a ${width} px`).toBeLessThanOrEqual(0);
    const caja = await diente(page, 16).boundingBox();
    expect(caja?.width ?? 0, `ancho del diente a ${width} px`).toBeGreaterThanOrEqual(
      MIN_TOUCH_TARGET_PX,
    );
    expect(caja?.height ?? 0, `alto del diente a ${width} px`).toBeGreaterThanOrEqual(
      MIN_TOUCH_TARGET_PX,
    );
    if (width === 834) {
      await page.locator('#odontograma-titulo').scrollIntoViewIfNeeded();
      await page.screenshot({ path: 'test-results/capturas/ipad-vertical-odontograma.png' });
    }
  }
});

test.describe('teclado y lector de pantalla', () => {
  test('con teclado: Enter abre el diente, Escape cierra y el foco vuelve al diente', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'Prueba de teclado físico');
    await abrirOdontograma(page, 'Odontograma teclado');

    await diente(page, 11).focus();
    await page.keyboard.press('Enter');
    await expect(panel(page).getByRole('heading', { name: 'Diente 11' })).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(panel(page)).toHaveCount(0);
    await expect(diente(page, 11)).toBeFocused();
  });

  test('la paleta nombra el estado además del color', async ({ page }) => {
    await abrirOdontograma(page, 'Odontograma nombres');
    await diente(page, 46).click();

    await expect(panel(page).getByRole('button', { name: 'Endodoncia, por hacer' })).toBeVisible();
    await expect(panel(page).getByRole('button', { name: 'Endodoncia, realizado' })).toBeVisible();
  });

  test('en la hoja modal (celular) Tab no sale del panel', async ({ page, viewport }) => {
    test.skip((viewport?.width ?? 0) >= 1024, 'Desde 1024 px el panel no es modal');
    await abrirOdontograma(page, 'Odontograma foco');
    await diente(page, 21).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    for (let i = 0; i < 40; i++) await page.keyboard.press('Tab');
    const dentroDelPanel = await page.evaluate(() =>
      document.querySelector('[data-testid="panel-diente"]')?.contains(document.activeElement),
    );
    expect(dentroDelPanel).toBe(true);
  });
});

test('en la hoja, el diente grande muestra los símbolos de diente completo y las prótesis', async ({
  page,
  viewport,
}, testInfo) => {
  test.skip((viewport?.width ?? 0) >= 1024, 'Desde 1024 px el odontograma queda a la vista');
  await abrirOdontograma(page, 'Odontograma vista previa');
  const simbolos = page.getByTestId('diente-grande').getByTestId('simbolo-diente');

  await diente(page, 21).click();
  await expect(simbolos).toHaveCount(0);
  await opcion(page, 'endodoncia-por_hacer').click();
  await expect(simbolos).toHaveCount(1);
  await expect(simbolos).toHaveAttribute('stroke', ROJO);
  await opcion(page, 'corona-realizado').click();
  await expect(simbolos).toHaveCount(2);
  // En celular la paleta queda más abajo: el diente pequeño de la cabecera fija sigue a la vista
  const mini = page.getByTestId('diente-mini');
  if (await mini.isVisible()) {
    await expect(mini).toBeInViewport();
    await expect(mini.getByTestId('simbolo-diente')).toHaveCount(2);
  }
  await page.screenshot({
    path: `test-results/capturas/${testInfo.project.name}-odontograma-vista-previa.png`,
  });

  // La prótesis total cubre la fila: también se ve en el diente grande de otro diente de la arcada
  await opcion(page, 'protesis_total-por_hacer').click();
  await expect(simbolos).toHaveCount(3);
  await panel(page).evaluate((el) => el.scrollTo(0, 0));
  await page.screenshot({
    path: `test-results/capturas/${testInfo.project.name}-odontograma-diente-grande.png`,
  });
  await panel(page).getByRole('button', { name: 'Listo' }).click();
  await diente(page, 24).click();
  await expect(simbolos).toHaveCount(1);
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

test('el panel del diente es táctil: botones de 44 px o más y sin scroll horizontal', async ({
  page,
}) => {
  await abrirOdontograma(page, 'Odontograma táctil');
  await diente(page, 21).click();

  for (const boton of await panel(page).getByRole('button').all()) {
    if (!(await boton.isVisible())) continue;
    expect((await boton.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
  }
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
