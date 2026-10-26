import { expect, test } from '@playwright/test';
import { ingresar, registrarPaciente } from './datos-prueba';

const MIN_TOUCH_TARGET_PX = 44;

test('el registro de actividad muestra quién registró, abrió y cambió la ficha', async ({
  page,
}, testInfo) => {
  await ingresar(page, 'principal');
  const nombre = await registrarPaciente(page, 'Auditoria');
  const apellido = nombre.split(' ').at(-1) ?? '';

  // Cambia la historia: queda qué campo cambió, no su valor
  await page
    .getByRole('navigation', { name: 'Secciones del paciente' })
    .getByRole('link', { name: 'Historia clínica' })
    .click();
  // El primer guardado crea la historia; el segundo la cambia
  await page.getByLabel('Signos vitales').fill('PA 120/80');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByTestId('estado-guardado')).toHaveText('Guardado');
  await page.getByLabel('Motivo de consulta').fill('Dolor en el molar');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByTestId('estado-guardado')).toHaveText('Guardado');

  await page
    .getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('link', { name: 'Configuración' })
    .click();
  await page.getByRole('link', { name: 'Ver el registro' }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: 'Registro de actividad' }),
  ).toBeVisible();
  await page.getByLabel('Buscar paciente').fill(apellido);

  const registro = page.getByTestId('registro-actividad');
  // La búsqueda espera a que se deje de escribir: solo deben quedar entradas de este paciente
  await expect(registro.getByRole('link').filter({ hasNotText: apellido })).toHaveCount(0);
  await expect(registro.getByRole('heading', { level: 2, name: 'Hoy' })).toBeVisible();
  for (const texto of [
    'Registró al paciente',
    'Abrió la ficha',
    'Creó la historia clínica',
    'Cambió la historia clínica: Motivo de consulta',
  ]) {
    await expect(registro.getByText(texto)).toBeVisible();
  }
  await expect(registro.getByText('Dolor en el molar')).toHaveCount(0);
  await expect(registro.getByText('Od. Principal (demo)').first()).toBeVisible();

  // Táctil y sin desborde
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const bajos = await page.evaluate((minimo) => {
    const controles = document.querySelectorAll<HTMLElement>('main a, main button, main input');
    return Array.from(controles)
      .filter((c) => c.offsetParent !== null && c.getBoundingClientRect().height < minimo)
      .map((c) => c.outerHTML.slice(0, 80));
  }, MIN_TOUCH_TARGET_PX);
  expect(bajos).toEqual([]);
  await page.screenshot({ path: `test-results/capturas/${testInfo.project.name}-actividad.png` });

  // Desde el registro se vuelve a la ficha del paciente
  await registro
    .getByRole('link', { name: new RegExp(apellido) })
    .first()
    .click();
  await expect(page).toHaveURL(/\/pacientes\/[0-9a-f-]{36}$/);
});

test('sin actividad del paciente buscado, lo dice', async ({ page }) => {
  await ingresar(page, 'principal');
  await page.goto('/configuracion/actividad');
  await page.getByLabel('Buscar paciente').fill('no-existe-nadie');
  await expect(
    page.getByText('No hay actividad de pacientes que coincidan con «no-existe-nadie».'),
  ).toBeVisible();
});
