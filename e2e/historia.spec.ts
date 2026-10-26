import { expect, test, type Page } from '@playwright/test';
import { ingresar, registrarPaciente } from './datos-prueba';

const MIN_TOUCH_TARGET_PX = 44;

/** Cada prueba usa su propio paciente para que los dispositivos no se pisen la historia. */
async function abrirHistoria(page: Page, etiqueta: string): Promise<string> {
  await ingresar(page, 'principal');
  const nombre = await registrarPaciente(page, etiqueta);
  await page
    .getByRole('navigation', { name: 'Secciones del paciente' })
    .getByRole('link', { name: 'Historia clínica' })
    .click();
  await expect(page.getByLabel('Motivo de consulta')).toBeVisible();
  return nombre;
}

const antecedente = (page: Page, nombre: string) =>
  page.getByRole('group', { name: nombre, exact: true });
const estadoGuardado = (page: Page) => page.getByTestId('estado-guardado');

/** Firma con el mouse dentro del recuadro, como lo haría el paciente con el dedo. */
async function firmar(page: Page): Promise<void> {
  const recuadro = page.getByTestId('recuadro-firma');
  const caja = await recuadro.boundingBox();
  if (!caja) throw new Error('No se ve el recuadro de la firma');
  const y = caja.y + caja.height * 0.6;
  await page.mouse.move(caja.x + caja.width * 0.2, y);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) {
    await page.mouse.move(caja.x + caja.width * (0.2 + i * 0.05), y - Math.sin(i) * 20);
  }
  await page.mouse.up();
}

test('la historia sigue el orden del Word, se guarda y se conserva al recargar', async ({
  page,
}, testInfo) => {
  await abrirHistoria(page, 'Historia guardar');

  // Mismo orden que el Word (D-015)
  const titulos = [
    'Historia clínica',
    'Antecedentes personales',
    'Declaración',
    'Examen del sistema estomatognático',
    'Odontograma',
    'Indicadores',
  ];
  const posiciones: number[] = [];
  for (const titulo of titulos) {
    const caja = await page
      .getByRole('heading', { level: 2, name: titulo, exact: true })
      .boundingBox();
    posiciones.push(caja?.y ?? -1);
  }
  expect(posiciones).toEqual([...posiciones].sort((a, b) => a - b));
  await expect(page.getByTestId('lugar-fecha')).toHaveText(/\d{2}\/\d{2}\/\d{4}/);

  // Sin cambios no hay barra de guardar: no tapa la historia
  await expect(page.getByRole('button', { name: 'Guardar' })).toBeHidden();
  await page.getByLabel('Motivo de consulta').fill('Dolor en el molar inferior derecho');
  await page.getByLabel('Signos vitales').fill('PA 120/80, FC 72');
  await expect(estadoGuardado(page)).toHaveText('Cambios sin guardar');

  await antecedente(page, 'Hipertensión arterial').getByRole('button', { name: 'No' }).click();
  // "Especifique" aparece solo al responder Sí
  await expect(page.getByLabel('Especifique: Alergias')).toBeHidden();
  await antecedente(page, 'Alergias').getByRole('button', { name: 'Sí' }).click();
  await page.getByLabel('Especifique: Alergias').fill('Penicilina');
  await page.getByLabel('Labios', { exact: true }).fill('Sin lesiones');
  await antecedente(page, 'Placa').getByRole('button', { name: '2' }).click();
  await antecedente(page, 'Enfermedad periodontal').getByRole('button', { name: 'Leve' }).click();
  await page.getByLabel('Total de dientes').fill('28');

  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(estadoGuardado(page)).toHaveText('Guardado');
  await expect(page.getByRole('button', { name: 'Guardar' })).toBeDisabled();

  await page.reload();
  await expect(page.getByLabel('Motivo de consulta')).toHaveValue(
    'Dolor en el molar inferior derecho',
  );
  await expect(page.getByLabel('Signos vitales')).toHaveValue('PA 120/80, FC 72');
  await expect(
    antecedente(page, 'Hipertensión arterial').getByRole('button', { name: 'No' }),
  ).toHaveAttribute('aria-pressed', 'true');
  // Lo que no se respondió sigue sin responder, no como "No"
  await expect(antecedente(page, 'Diabetes').getByRole('button', { name: 'No' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(page.getByLabel('Especifique: Alergias')).toHaveValue('Penicilina');
  await expect(page.getByLabel('Labios', { exact: true })).toHaveValue('Sin lesiones');
  await expect(antecedente(page, 'Placa').getByRole('button', { name: '2' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByLabel('Total de dientes')).toHaveValue('28');

  // Táctil y sin desborde
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  // Una sola medición en la página: control por control, WebKit pasa de los 30 s
  const bajos = await page.evaluate((minimo) => {
    const controles = document.querySelectorAll<HTMLElement>(
      'main form button, main form input, main form textarea',
    );
    return Array.from(controles)
      .filter((c) => c.offsetParent !== null && c.getBoundingClientRect().height < minimo)
      .map((c) => c.outerHTML.slice(0, 80));
  }, MIN_TOUCH_TARGET_PX);
  expect(bajos).toEqual([]);
  // Captura de la ventana: el contenido se desplaza dentro de <main> (L-011)
  await page.screenshot({ path: `test-results/capturas/${testInfo.project.name}-historia.png` });
});

test('el total de dientes no acepta más de 52', async ({ page }) => {
  await abrirHistoria(page, 'Historia total');
  await page.getByLabel('Total de dientes').fill('60');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(estadoGuardado(page)).toHaveText('Revisa los campos marcados.');
  await expect(page.getByText('Escribe un número entero de 0 a 52.')).toBeVisible();
});

test('el paciente firma la declaración con el dedo y se pide firma nueva si cambian los antecedentes', async ({
  page,
}, testInfo) => {
  const nombre = await abrirHistoria(page, 'Historia firma');
  const declaracion = page.getByTestId('declaracion');
  await expect(declaracion.getByTestId('estado-firma')).toHaveText('Todavía no está firmada.');

  await antecedente(page, 'Diabetes').getByRole('button', { name: 'No' }).click();
  // Firmar guarda antes la historia: la base copia los antecedentes guardados (D-052)
  await declaracion.getByRole('button', { name: 'Firmar la declaración' }).click();
  const hoja = page.getByRole('dialog', { name: 'Firma del paciente' });
  await expect(hoja).toBeVisible();
  await expect(hoja).toContainText(nombre);
  await expect(hoja).toContainText('Declaro que he contestado todas las preguntas');
  await expect(hoja.getByRole('button', { name: 'Firmar' })).toBeDisabled();

  await firmar(page);
  await page.screenshot({ path: `test-results/capturas/${testInfo.project.name}-hoja-firma.png` });
  await hoja.getByRole('button', { name: 'Firmar' }).click();
  await expect(hoja).toBeHidden();
  await expect(declaracion.getByTestId('estado-firma')).toContainText(
    /Firmada el \d{2}\/\d{2}\/\d{4}/,
  );
  await expect(declaracion.getByRole('img', { name: 'Firma del paciente' })).toBeVisible();
  await expect(page.getByText('Cambios sin guardar')).toBeHidden();
  await declaracion.screenshot({
    path: `test-results/capturas/${testInfo.project.name}-firma-vigente.png`,
  });

  // Cambia un antecedente: la firma ya no los avala
  await antecedente(page, 'Diabetes').getByRole('button', { name: 'Sí' }).click();
  await expect(declaracion.getByTestId('estado-firma')).toContainText('hay que firmar de nuevo');
  await expect(declaracion.getByRole('button', { name: 'Firmar de nuevo' })).toBeVisible();
  await declaracion.screenshot({
    path: `test-results/capturas/${testInfo.project.name}-firma-desactualizada.png`,
  });
});

test('avisa antes de salir de la historia con cambios sin guardar', async ({ page }) => {
  await abrirHistoria(page, 'Historia salir');
  await page.getByLabel('Motivo de consulta').fill('Control');
  const pestanas = page.getByRole('navigation', { name: 'Secciones del paciente' });

  page.once('dialog', (dialogo) => {
    expect(dialogo.message()).toContain('cambios sin guardar');
    void dialogo.dismiss();
  });
  await pestanas.getByRole('link', { name: 'Datos' }).click();
  await expect(page.getByLabel('Motivo de consulta')).toHaveValue('Control');

  page.once('dialog', (dialogo) => void dialogo.accept());
  await pestanas.getByRole('link', { name: 'Datos' }).click();
  await expect(page.getByLabel('Motivo de consulta')).toBeHidden();
});

test('no sobrescribe lo que otro dispositivo guardó después de abrir la historia', async ({
  page,
  context,
}) => {
  // Dos páginas abiertas: en WebKit tarda más que el límite normal
  test.slow();
  await abrirHistoria(page, 'Historia conflicto');
  const url = page.url();
  // La misma odontóloga con la historia abierta en otro dispositivo (iPad y PC)
  const otra = await context.newPage();
  await otra.goto(url);
  await expect(otra.getByLabel('Motivo de consulta')).toBeVisible();

  await otra.getByLabel('Motivo de consulta').fill('Escrito en el otro dispositivo');
  await otra.getByRole('button', { name: 'Guardar' }).click();
  await expect(estadoGuardado(otra)).toHaveText('Guardado');

  await page.getByLabel('Motivo de consulta').fill('Escrito aquí, sin recargar');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(estadoGuardado(page)).toContainText('se guardó en otro dispositivo');
  await page.screenshot({
    path: `test-results/capturas/${test.info().project.name}-historia-conflicto.png`,
  });
  await page.getByRole('button', { name: 'Recargar la historia' }).click();
  await expect(page.getByLabel('Motivo de consulta')).toHaveValue('Escrito en el otro dispositivo');
});
