import { expect, type Page } from '@playwright/test';

/** Usuarias ficticias de supabase/seed.sql (solo Supabase local). */
export const USUARIAS = {
  principal: { usuario: 'principal', clave: 'Principal-Demo-2026', nombre: 'Od. Principal (demo)' },
  suplente: { usuario: 'suplente', clave: 'Suplente-Demo-2026', nombre: 'Od. Suplente (demo)' },
} as const;

export const CLINICA_SEED = 'Smile Dental Studio';

/** Pacientes ficticios de supabase/seed.sql. */
export const PACIENTES_SEED = {
  mariaJose: { nombre: 'María José Prueba Uno', cedula: '1700000019', numero: 1 },
  luisAndres: { nombre: 'Luis Andrés Demo Dos', pasaporte: 'PD1234567' },
  sofia: { nombre: 'Sofía Prueba Tres' },
} as const;

/**
 * Cédula inventada que pasa el dígito verificador (provincia 17). Cambia en cada llamada para no
 * chocar con pacientes de corridas anteriores.
 */
export function cedulaFicticia(): string {
  const nueve = `17${Math.floor(Math.random() * 6)}${String(Date.now() + Math.floor(Math.random() * 1e6)).slice(-6)}`;
  const coeficientes = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  const suma = coeficientes.reduce((total, c, i) => {
    const producto = Number(nueve[i]) * c;
    return total + (producto > 9 ? producto - 9 : producto);
  }, 0);
  return `${nueve}${(10 - (suma % 10)) % 10}`;
}

export async function ingresar(page: Page, quien: keyof typeof USUARIAS): Promise<void> {
  const usuaria = USUARIAS[quien];
  await page.goto('/ingresar');
  await page.getByLabel('Usuario').fill(usuaria.usuario);
  await page.getByLabel('Contraseña').fill(usuaria.clave);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('banner')).toContainText(usuaria.nombre);
}
