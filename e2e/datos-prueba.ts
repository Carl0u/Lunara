import { expect, type Page } from '@playwright/test';

/** Usuarias ficticias de supabase/seed.sql (solo Supabase local). */
export const USUARIAS = {
  principal: { usuario: 'principal', clave: 'Principal-Demo-2026', nombre: 'Od. Principal (demo)' },
  suplente: { usuario: 'suplente', clave: 'Suplente-Demo-2026', nombre: 'Od. Suplente (demo)' },
} as const;

export const CLINICA_SEED = 'Smile Dental Studio';

export async function ingresar(page: Page, quien: keyof typeof USUARIAS): Promise<void> {
  const usuaria = USUARIAS[quien];
  await page.goto('/ingresar');
  await page.getByLabel('Usuario').fill(usuaria.usuario);
  await page.getByLabel('Contraseña').fill(usuaria.clave);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('banner')).toContainText(usuaria.nombre);
}
