import { expect, test } from '@playwright/test';
import { CLINICA_SEED, ingresar, SALUDO, USUARIAS } from './datos-prueba';

test('sin sesión, cualquier sección manda a la pantalla de ingreso', async ({ page }) => {
  await page.goto('/agenda');
  await expect(page).toHaveURL(/\/ingresar$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Ingresar a Lunara' })).toBeVisible();
  await expect(page.getByRole('note')).toHaveText('Datos de prueba, no ingresar pacientes reales');
});

test('una contraseña incorrecta no deja entrar', async ({ page }) => {
  await page.goto('/ingresar');
  await page.getByLabel('Usuario').fill(USUARIAS.principal.usuario);
  await page.getByLabel('Contraseña').fill('no-es-la-clave');
  await page.getByRole('button', { name: 'Ingresar' }).click();

  await expect(page.getByRole('alert')).toHaveText('Usuario o contraseña incorrectos.');
  await expect(page).toHaveURL(/\/ingresar$/);
});

test('la principal entra con su usuario y la sesión sigue abierta al volver a abrir la app', async ({
  page,
}, testInfo) => {
  await ingresar(page, 'principal');
  await expect(page.getByRole('heading', { level: 1, name: SALUDO })).toBeVisible();
  await expect(page.getByRole('banner')).toContainText(CLINICA_SEED);
  await page.screenshot({ path: `test-results/capturas/${testInfo.project.name}-sesion.png` });

  await page.reload();
  await expect(page.getByRole('banner')).toContainText(USUARIAS.principal.nombre);

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/ingresar$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/ingresar$/);
});

test('la suplente entra con su propio usuario y ve la misma clínica', async ({ page }) => {
  await ingresar(page, 'suplente');
  await expect(page.getByRole('banner')).toContainText(CLINICA_SEED);
  await expect(page.getByRole('navigation').getByRole('link')).toHaveCount(4);
});

test('también se puede ingresar escribiendo el correo interno completo (D-053)', async ({
  page,
}) => {
  await page.goto('/ingresar');
  await page.getByLabel('Usuario').fill(`${USUARIAS.suplente.usuario}@usuarios.lunara.invalid`);
  await page.getByLabel('Contraseña').fill(USUARIAS.suplente.clave);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('banner')).toContainText(USUARIAS.suplente.nombre);
});

test('pantalla de ingreso: sin scroll horizontal y campos táctiles', async ({ page }, testInfo) => {
  await page.goto('/ingresar');
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  for (const field of [page.getByLabel('Usuario'), page.getByLabel('Contraseña')]) {
    expect((await field.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
  await page.screenshot({ path: `test-results/capturas/${testInfo.project.name}-ingreso.png` });
});
