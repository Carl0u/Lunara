import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import type { Paciente } from './models';
import { PatientFormPage } from './patient-form-page';
import { AppError } from '../../core/app-error';
import { PatientsService } from './patients-service';
import { PATIENTS_TEXTS } from './texts';

const SAVED: Paciente = {
  id: 'p-1',
  numeroHistoria: 7,
  nombres: 'María José',
  apellidos: 'Prueba Uno',
  tipoDocumento: 'cedula',
  numeroDocumento: '1700000019',
  fechaNacimiento: '1990-05-15',
  profesion: null,
  celular: '0990000001',
  correo: null,
  canalLlegada: null,
  activo: true,
};

async function render() {
  const patients = { create: vi.fn(), update: vi.fn(), get: vi.fn() };
  TestBed.configureTestingModule({
    imports: [PatientFormPage],
    providers: [
      provideRouter([{ path: 'pacientes/:id', children: [] }]),
      { provide: PatientsService, useValue: patients },
    ],
  });
  const fixture = TestBed.createComponent(PatientFormPage);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;

  const type = async (selector: string, value: string) => {
    const input = element.querySelector<HTMLInputElement | HTMLSelectElement>(selector);
    if (!input) throw new Error(`Falta ${selector}`);
    input.value = value;
    input.dispatchEvent(new Event(input instanceof HTMLSelectElement ? 'change' : 'input'));
    await fixture.whenStable();
  };
  const chooseDocument = async (label: string) => {
    const radio = Array.from(element.querySelectorAll<HTMLLabelElement>('fieldset label')).find(
      (l) => l.textContent?.trim() === label,
    );
    radio?.querySelector('input')?.click();
    await fixture.whenStable();
  };
  const fillValid = async () => {
    await type('#nombres', 'María José');
    await type('#apellidos', 'Prueba Uno');
    await type('#numero-documento', '1700000019');
    await type('#fecha-nacimiento', '1990-05-15');
    await type('#celular', '0990000001');
  };
  const submit = async () => {
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  };
  return { patients, fixture, element, type, chooseDocument, fillValid, submit };
}

describe('PatientFormPage', () => {
  it('calcula la edad en vivo al poner la fecha de nacimiento', async () => {
    const { element, type } = await render();
    await type('#fecha-nacimiento', '2000-01-01');
    expect(element.querySelector('[data-testid="edad"]')?.textContent).toMatch(/\d+ años/);
  });

  it('no guarda si faltan los campos obligatorios y marca cada uno', async () => {
    const { patients, element, submit } = await render();
    await submit();

    expect(patients.create).not.toHaveBeenCalled();
    expect(element.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      PATIENTS_TEXTS.form.errors.invalid,
    );
    expect(element.textContent).toContain(PATIENTS_TEXTS.form.errors.required);
  });

  it('avisa si el dígito verificador no cuadra, pero deja guardar (D-042)', async () => {
    const { patients, element, type, fillValid, submit } = await render();
    patients.create.mockResolvedValue(SAVED);
    await fillValid();
    await type('#numero-documento', '1700000018');

    expect(element.textContent).toContain(PATIENTS_TEXTS.form.cedulaWarning);
    await submit();
    expect(patients.create).toHaveBeenCalledWith(
      expect.objectContaining({ tipoDocumento: 'cedula', numeroDocumento: '1700000018' }),
    );
  });

  it('con "sin documento" oculta el número y guarda sin él', async () => {
    const { patients, element, chooseDocument, fillValid, submit } = await render();
    patients.create.mockResolvedValue(SAVED);
    await fillValid();
    await chooseDocument(PATIENTS_TEXTS.documentTypes.sin_documento);

    expect(element.querySelector('#numero-documento')).toBeNull();
    await submit();
    expect(patients.create).toHaveBeenCalledWith(
      expect.objectContaining({ tipoDocumento: 'sin_documento', numeroDocumento: null }),
    );
  });

  it('rechaza un celular que no es 09 + 8 dígitos', async () => {
    const { patients, element, fillValid, type, submit } = await render();
    await fillValid();
    await type('#celular', '0290000001');
    await submit();

    expect(patients.create).not.toHaveBeenCalled();
    expect(element.textContent).toContain(PATIENTS_TEXTS.form.errors.celular);
  });

  it('si el documento ya existe, muestra el paciente que lo tiene', async () => {
    const { patients, element, fillValid, submit } = await render();
    patients.create.mockRejectedValue(
      new AppError('duplicate', { id: 'p-9', nombreCompleto: 'Ana Prueba', numeroHistoria: 3 }),
    );
    await fillValid();
    await submit();

    const alert = element.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain(PATIENTS_TEXTS.form.errors.duplicate);
    expect(alert?.querySelector('a')?.getAttribute('href')).toBe('/pacientes/p-9');
    expect(alert?.textContent).toContain('Ana Prueba (N° 3)');
  });

  it('al guardar abre la ficha del paciente', async () => {
    const { patients, fillValid, submit } = await render();
    patients.create.mockResolvedValue(SAVED);
    await fillValid();
    await submit();

    expect(TestBed.inject(Router).url).toBe('/pacientes/p-1');
  });
});
