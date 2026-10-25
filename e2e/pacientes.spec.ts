import { expect, test, type Page } from '@playwright/test';
import { cedulaFicticia, ingresar, PACIENTES_SEED } from './datos-prueba';

const MIN_TOUCH_TARGET_PX = 44;

async function abrirPacientes(page: Page): Promise<void> {
  await ingresar(page, 'principal');
  await page
    .getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('link', { name: 'Pacientes' })
    .click();
  await expect(page.getByRole('heading', { level: 1, name: 'Pacientes' })).toBeVisible();
}

async function buscar(page: Page, texto: string): Promise<void> {
  await page.getByLabel('Buscar paciente').fill(texto);
}

async function revisarDiseno(page: Page, captura: string, proyecto: string): Promise<void> {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const controls = page.locator(
    'main button, main select, main input:not([type="radio"]), main a, main label:has(input[type="radio"])',
  );
  for (const control of await controls.all()) {
    if (!(await control.isVisible())) continue;
    expect((await control.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET_PX);
  }
  await page.screenshot({ path: `test-results/capturas/${proyecto}-${captura}.png` });
}

test('registra un paciente, calcula la edad, le da N° de historia y se encuentra al buscar', async ({
  page,
}, testInfo) => {
  const cedula = cedulaFicticia();
  const apellidos = `Prueba E2E ${Date.now()}`;
  await abrirPacientes(page);

  await page.getByRole('link', { name: 'Nuevo paciente' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Nuevo paciente' })).toBeVisible();
  await page.getByLabel('Nombres').fill('José Ánder');
  await page.getByLabel('Apellidos').fill(apellidos);
  await page.getByLabel('Número de cédula').fill(cedula);
  await page.getByLabel('Fecha de nacimiento').fill('1990-05-15');
  await expect(page.getByTestId('edad')).toHaveText(/\d+ años/);
  await page.getByLabel('Celular').fill('0990001234');
  await revisarDiseno(page, 'paciente-nuevo', testInfo.project.name);

  await page.getByRole('button', { name: 'Guardar' }).click();

  await expect(page).toHaveURL(/\/pacientes\/[0-9a-f-]{36}$/);
  await expect(
    page.getByRole('heading', { level: 1, name: `José Ánder ${apellidos}` }),
  ).toBeVisible();
  await expect(page.getByTestId('numero-historia')).toHaveText(/N° \d+/);
  await expect(
    page.getByRole('status').filter({ hasText: /Paciente registrado · N° \d+/ }),
  ).toBeVisible();
  await expect(page.getByText(`Cédula ${cedula}`).first()).toBeVisible();
  await revisarDiseno(page, 'ficha', testInfo.project.name);

  await page.getByRole('link', { name: 'Pacientes', exact: true }).first().click();
  await buscar(page, cedula);
  await expect(page.getByRole('link', { name: new RegExp(apellidos) })).toBeVisible();
  // Sin acentos ni mayúsculas
  await buscar(page, `jose ander ${apellidos.split(' ').at(-1)}`);
  await expect(page.getByRole('link', { name: new RegExp(apellidos) })).toBeVisible();
});

test('avisa si el dígito verificador de la cédula no cuadra (D-042)', async ({ page }) => {
  await abrirPacientes(page);
  await page.getByRole('link', { name: 'Nuevo paciente' }).click();

  await page.getByLabel('Número de cédula').fill('1700000018');

  await expect(page.getByText('El dígito verificador de la cédula no cuadra')).toBeVisible();
});

test('no deja registrar un documento repetido y muestra quién lo tiene', async ({ page }) => {
  const { cedula, nombre, numero } = PACIENTES_SEED.mariaJose;
  await abrirPacientes(page);
  await page.getByRole('link', { name: 'Nuevo paciente' }).click();

  await page.getByLabel('Nombres').fill('Otra');
  await page.getByLabel('Apellidos').fill('Persona Prueba');
  await page.getByLabel('Número de cédula').fill(cedula);
  await page.getByLabel('Fecha de nacimiento').fill('1995-01-01');
  await page.getByLabel('Celular').fill('0990009999');
  await page.getByRole('button', { name: 'Guardar' }).click();

  const aviso = page.getByRole('alert');
  await expect(aviso).toContainText('Ya existe un paciente con este documento');
  await aviso.getByRole('link', { name: `${nombre} (N° ${numero})` }).click();
  await expect(page.getByRole('heading', { level: 1, name: nombre })).toBeVisible();
});

test('lista y busca pacientes; a un bebé le muestra la edad en meses', async ({
  page,
}, testInfo) => {
  await abrirPacientes(page);
  // La lista inicial muestra 50 por apellido; con muchos pacientes de pruebas anteriores se busca
  await expect(
    page.getByRole('list', { name: 'Pacientes' }).getByRole('link').first(),
  ).toBeVisible();
  await revisarDiseno(page, 'pacientes', testInfo.project.name);
  await buscar(page, 'prueba uno');
  await expect(page.getByRole('link', { name: /Prueba Uno, María José/ })).toBeVisible();

  await buscar(page, 'sofia prueba tres');
  const sofia = page.getByRole('link', { name: /Prueba Tres, Sofía/ });
  await expect(sofia).toBeVisible();
  await expect(sofia).toContainText(/\d+ meses/);
  await expect(sofia).toContainText('Sin documento');

  await buscar(page, 'no-existe-nadie');
  await expect(page.getByText('No encontramos pacientes con «no-existe-nadie».')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Registrar paciente' })).toBeVisible();
});

test('la ficha tiene las pestañas Datos, Citas, Historia clínica y Evoluciones', async ({
  page,
}) => {
  await abrirPacientes(page);
  await page.getByRole('link', { name: /Demo Dos, Luis Andrés/ }).click();

  const pestanas = page.getByRole('navigation', { name: 'Secciones del paciente' });
  await expect(pestanas.getByRole('link', { name: 'Datos' })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(
    page.getByText(`Pasaporte ${PACIENTES_SEED.luisAndres.pasaporte}`).first(),
  ).toBeVisible();

  await pestanas.getByRole('link', { name: 'Historia clínica' }).click();
  await expect(page).toHaveURL(/\/historia$/);
  await expect(page.getByRole('heading', { name: 'Odontograma', exact: true })).toBeVisible();

  await pestanas.getByRole('link', { name: 'Evoluciones' }).click();
  await expect(page.getByText('Esta sección está en construcción.')).toBeVisible();
});

test.describe('edición (solo en escritorio, para no pisarse entre dispositivos)', () => {
  test.skip(
    ({ browserName, isMobile }) => browserName !== 'chromium' || isMobile,
    'Modifica un paciente del seed',
  );

  test('edita los datos de un paciente y conserva su N° de historia', async ({ page }) => {
    await abrirPacientes(page);
    await page.getByRole('link', { name: /Demo Dos, Luis Andrés/ }).click();
    const numero = (await page.getByTestId('numero-historia').textContent())?.trim() ?? '';

    await page.getByRole('link', { name: 'Editar datos' }).click();
    await page.getByLabel(/Profesión/).fill('Ingeniero de prueba');
    await page.getByRole('button', { name: 'Guardar' }).click();

    await expect(page.getByText('Ingeniero de prueba')).toBeVisible();
    await expect(page.getByTestId('numero-historia')).toHaveText(numero);

    await page.getByRole('link', { name: 'Editar datos' }).click();
    await page.getByLabel(/Profesión/).fill('');
    await page.getByRole('button', { name: 'Guardar' }).click();
    await expect(page.getByRole('link', { name: 'Editar datos' })).toBeVisible();
  });
});
