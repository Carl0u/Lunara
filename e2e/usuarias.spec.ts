import { expect, type Page, test } from '@playwright/test';
import {
  crearUsuariaPorApi,
  ingresar,
  ingresarCon,
  SALUDO,
  USUARIAS,
  usuarioUnico,
} from './datos-prueba';

const MIN_TOUCH_TARGET_PX = 44;
const CLAVE_NUEVA = 'Nueva-Clave-2026';

/** Sin scroll horizontal y todos los controles visibles de 44 px o más. */
async function revisarTactil(page: Page): Promise<void> {
  const { overflow, bajos } = await page.evaluate((minimo) => {
    const controles = document.querySelectorAll<HTMLElement>('main a, main button, main input');
    return {
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      bajos: Array.from(controles)
        .filter((c) => c.offsetParent !== null && c.getBoundingClientRect().height < minimo)
        .map((c) => c.outerHTML.slice(0, 80)),
    };
  }, MIN_TOUCH_TARGET_PX);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(bajos).toEqual([]);
}

/** Pantalla obligatoria: elige la contraseña propia y entra. */
async function elegirContrasena(page: Page, clave: string): Promise<void> {
  await page.getByLabel('Contraseña nueva', { exact: true }).fill(clave);
  await page.getByLabel('Repite la contraseña nueva').fill(clave);
  await page.getByRole('button', { name: 'Guardar y entrar' }).click();
}

function fila(page: Page, usuario: string) {
  return page.locator(`li[data-usuario="${usuario}"]`);
}

test('Configuración → Usuarias: quién es quién y qué se puede hacer con cada una', async ({
  page,
}, testInfo) => {
  await ingresar(page, 'principal');
  await page
    .getByRole('navigation', { name: 'Navegación principal' })
    .getByRole('link', { name: 'Configuración' })
    .click();
  await page.getByRole('link', { name: 'Ver usuarias' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Usuarias' })).toBeVisible();

  // La propietaria es una misma: sin restablecer ni desactivar, solo Mi cuenta
  const propia = fila(page, USUARIAS.principal.usuario);
  await expect(propia).toContainText('Tú');
  await expect(propia).toContainText('Propietaria');
  await expect(propia.getByRole('link', { name: 'Mi cuenta' })).toBeVisible();
  await expect(propia.getByRole('button')).toHaveCount(0);

  const suplente = fila(page, USUARIAS.suplente.usuario);
  await expect(suplente.getByRole('button', { name: 'Restablecer contraseña' })).toBeVisible();
  await expect(suplente.getByRole('button', { name: 'Desactivar' })).toBeVisible();

  await revisarTactil(page);
  await page.screenshot({
    path: `test-results/capturas/${testInfo.project.name}-usuarias.png`,
    fullPage: true,
  });
});

test('con la contraseña temporal solo se puede elegir una propia; luego entra y cambia sus datos', async ({
  page,
  request,
}, testInfo) => {
  test.slow();
  const nueva = await crearUsuariaPorApi(request, 'temporal');
  await ingresarCon(page, nueva.usuario, nueva.clave);

  await expect(page).toHaveURL(/\/cambiar-contrasena$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Elige tu contraseña' })).toBeVisible();
  await expect(page.getByText(`Hola, ${nueva.nombre}.`)).toBeVisible();
  // No puede ir a ninguna otra parte
  await page.goto('/pacientes');
  await expect(page).toHaveURL(/\/cambiar-contrasena$/);

  // Reglas a la vista; una débil o distinta no se envía, y la temporal no sirve como nueva
  await page.getByLabel('Contraseña nueva', { exact: true }).fill('clave');
  await page.getByLabel('Repite la contraseña nueva').fill('clave');
  await expect(page.getByText('Una letra mayúscula (falta)')).toBeAttached();
  await page.getByRole('button', { name: 'Guardar y entrar' }).click();
  await expect(page.getByRole('alert')).toHaveText(
    'La contraseña nueva no cumple todas las reglas.',
  );
  await page.getByLabel('Repite la contraseña nueva').fill('otra');
  await expect(page.getByText('Las dos contraseñas no coinciden.')).toBeVisible();
  await revisarTactil(page);
  await page.screenshot({
    path: `test-results/capturas/${testInfo.project.name}-cambiar-contrasena.png`,
    fullPage: true,
  });
  await elegirContrasena(page, nueva.clave);
  await expect(page.getByRole('alert')).toHaveText('La contraseña nueva no puede ser la temporal.');

  await elegirContrasena(page, CLAVE_NUEVA);
  await expect(page.getByRole('heading', { level: 1, name: SALUDO })).toBeVisible();
  await expect(page.getByRole('banner')).toContainText(nueva.nombre);

  // Mi cuenta, desde su nombre en el encabezado
  await page.getByRole('banner').getByRole('link', { name: nueva.nombre }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mi cuenta' })).toBeVisible();
  await expect(page.getByText(`Tu usuario es «${nueva.usuario}».`)).toBeVisible();
  const nombreNuevo = `${nueva.nombre} B`;
  await page.getByLabel('Nombre', { exact: true }).fill(nombreNuevo);
  await page.getByRole('button', { name: 'Guardar nombre' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Nombre guardado.' })).toBeVisible();
  await expect(page.getByRole('banner')).toContainText(nombreNuevo);

  await page.getByLabel('Contraseña actual').fill('No-Es-La-2026');
  await page.getByLabel('Contraseña nueva', { exact: true }).fill('Otra-Clave-2026!');
  await page.getByLabel('Repite la contraseña nueva').fill('Otra-Clave-2026!');
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(page.getByRole('alert')).toHaveText('La contraseña actual no es correcta.');
  await page.getByLabel('Contraseña actual').fill(CLAVE_NUEVA);
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Contraseña cambiada.' })).toBeVisible();
  // Sigue dentro (la app volvió a entrar con la nueva) y la nueva es la que sirve
  await expect(page.getByRole('banner')).toContainText(nombreNuevo);
  await revisarTactil(page);
  await page.screenshot({
    path: `test-results/capturas/${testInfo.project.name}-mi-cuenta.png`,
    fullPage: true,
  });

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await ingresarCon(page, nueva.usuario, 'Otra-Clave-2026!');
  await expect(page.getByRole('banner')).toContainText(nombreNuevo);
});

test.describe('crear, desactivar y restablecer desde la pantalla (solo en escritorio)', () => {
  // Crea varias usuarias y abre dos navegadores: basta un dispositivo
  test.skip(
    ({ browserName, isMobile }) => browserName !== 'chromium' || isMobile,
    'Flujo largo con dos sesiones',
  );

  test('la principal crea una usuaria, la desactiva, la reactiva y le restablece la contraseña', async ({
    page,
    browser,
  }) => {
    test.slow();
    await ingresar(page, 'principal');
    await page.goto('/configuracion/usuarias');
    await page.getByRole('button', { name: 'Nueva usuaria' }).click();

    // El usuario se valida antes de enviar
    const usuario = usuarioUnico('pantalla');
    const nombre = `Od. Pantalla ${Date.now() % 100000}`;
    await page.getByLabel('Nombre', { exact: true }).fill(nombre);
    await page.getByLabel('Usuario', { exact: true }).fill('Con Espacios');
    await page.getByRole('button', { name: 'Crear usuaria' }).click();
    await expect(page.getByText(/^\s*El usuario debe tener de 3 a 30/)).toBeVisible();
    await page.getByLabel('Usuario', { exact: true }).fill(usuario);
    await page.getByRole('button', { name: 'Crear usuaria' }).click();

    const temporal = page.getByTestId('contrasena-temporal');
    await expect(
      temporal.getByRole('heading', { name: `Contraseña temporal de ${nombre}` }),
    ).toBeFocused();
    await expect(temporal.getByTestId('usuario-temporal')).toHaveText(usuario);
    const clave = (await temporal.getByTestId('clave-temporal').textContent())?.trim() ?? '';
    expect(clave).toMatch(/^[A-Z][a-z]{3}-\d{4}-[a-z]{4}$/);
    await temporal.getByRole('button', { name: 'Listo' }).click();
    await expect(temporal).toHaveCount(0);
    await expect(fila(page, usuario)).toContainText('Aún no elige su contraseña');

    // Un usuario repetido no se crea
    await page.getByRole('button', { name: 'Nueva usuaria' }).click();
    await page.getByLabel('Nombre', { exact: true }).fill('Otra');
    await page.getByLabel('Usuario', { exact: true }).fill(usuario);
    await page.getByRole('button', { name: 'Crear usuaria' }).click();
    await expect(page.getByRole('alert')).toHaveText(
      'Ya existe una usuaria con ese usuario. Elige otro.',
    );
    await page.getByRole('button', { name: 'Cancelar' }).click();

    // Desactivar pide confirmación; la desactivada ya no entra
    await fila(page, usuario).getByRole('button', { name: 'Desactivar' }).click();
    await expect(fila(page, usuario)).toContainText(`¿Desactivar a ${nombre}?`);
    await fila(page, usuario).getByRole('button', { name: 'Desactivar' }).click();
    await expect(
      page.getByRole('status').filter({ hasText: `${nombre} quedó desactivada.` }),
    ).toBeVisible();
    await expect(fila(page, usuario)).toContainText('Desactivada');

    const otra = await browser.newContext();
    const suya = await otra.newPage();
    await ingresarCon(suya, usuario, clave);
    await expect(suya.getByRole('alert')).toHaveText('Este usuario está desactivado.');

    await fila(page, usuario).getByRole('button', { name: 'Reactivar' }).click();
    await expect(
      page.getByRole('status').filter({ hasText: `${nombre} puede volver a entrar.` }),
    ).toBeVisible();

    // Restablecer da otra temporal y la anterior deja de servir
    await fila(page, usuario).getByRole('button', { name: 'Restablecer contraseña' }).click();
    await fila(page, usuario).getByRole('button', { name: 'Restablecer contraseña' }).click();
    const otraClave = (await page.getByTestId('clave-temporal').textContent())?.trim() ?? '';
    expect(otraClave).not.toBe(clave);

    await ingresarCon(suya, usuario, clave);
    await expect(suya.getByRole('alert')).toHaveText('Usuario o contraseña incorrectos.');
    await ingresarCon(suya, usuario, otraClave);
    await expect(suya).toHaveURL(/\/cambiar-contrasena$/);
    await otra.close();

    // Todo queda en el registro de actividad, con quién lo hizo
    await page.goto('/configuracion/actividad');
    const registro = page.getByTestId('registro-actividad');
    for (const texto of [
      `Creó la usuaria ${nombre}`,
      `Desactivó a ${nombre}`,
      `Reactivó a ${nombre}`,
      `Restableció la contraseña de ${nombre}`,
    ]) {
      await expect(registro.getByText(texto)).toBeVisible();
    }
  });
});
