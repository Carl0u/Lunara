import { TestBed } from '@angular/core/testing';
import { ClinicDataForm } from './clinic-data-form';
import { ClinicSettingsService, LOGO_MAX_BYTES } from './clinic-settings-service';
import type { ClinicaConfiguracion } from './models';
import { SETTINGS_TEXTS } from './texts';

const CLINICA: ClinicaConfiguracion = {
  id: 'c-1',
  nombreComercial: 'Clínica Prueba',
  direccion: null,
  ciudad: 'Santa Rosa',
  telefono: null,
  encabezadoLinea1: 'OD. PRUEBA',
  encabezadoLinea2: 'DENTAL STUDIO',
  logoRuta: null,
  pausaInicio: '12:00',
  pausaFin: '13:00',
};

async function render() {
  const settings = { saveClinic: vi.fn(), uploadLogo: vi.fn(), logoUrl: vi.fn() };
  TestBed.configureTestingModule({
    imports: [ClinicDataForm],
    providers: [{ provide: ClinicSettingsService, useValue: settings }],
  });
  const fixture = TestBed.createComponent(ClinicDataForm);
  fixture.componentRef.setInput('clinica', CLINICA);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const chooseFile = async (file: File) => {
    const input = element.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) throw new Error('Falta el campo del logo');
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  };
  return { settings, fixture, element, chooseFile };
}

describe('ClinicDataForm', () => {
  it('muestra los datos guardados de la clínica', async () => {
    const { element } = await render();
    expect(element.querySelector<HTMLInputElement>('#nombre-comercial')?.value).toBe('Clínica Prueba');
    expect(element.querySelector<HTMLInputElement>('#ciudad')?.value).toBe('Santa Rosa');
    expect(element.querySelector<HTMLInputElement>('#encabezado-2')?.value).toBe('DENTAL STUDIO');
  });

  it('no guarda sin nombre comercial', async () => {
    const { settings, fixture, element } = await render();
    const name = element.querySelector<HTMLInputElement>('#nombre-comercial');
    if (!name) throw new Error('Falta el nombre comercial');
    name.value = '  ';
    name.dispatchEvent(new Event('input'));
    element.querySelector('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(settings.saveClinic).not.toHaveBeenCalled();
    expect(element.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      SETTINGS_TEXTS.clinic.nameRequired,
    );
  });

  it('rechaza un logo que no es imagen PNG, JPG o WebP', async () => {
    const { settings, element, chooseFile } = await render();
    await chooseFile(new File(['%PDF'], 'logo.pdf', { type: 'application/pdf' }));

    expect(settings.uploadLogo).not.toHaveBeenCalled();
    expect(element.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      SETTINGS_TEXTS.header.logoWrongType,
    );
  });

  it('rechaza un logo de más de 2 MB', async () => {
    const { settings, element, chooseFile } = await render();
    const big = new File([new Uint8Array(LOGO_MAX_BYTES + 1)], 'logo.png', { type: 'image/png' });
    await chooseFile(big);

    expect(settings.uploadLogo).not.toHaveBeenCalled();
    expect(element.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      SETTINGS_TEXTS.header.logoTooBig,
    );
  });

  it('sube un logo válido y lo muestra', async () => {
    const { settings, element, chooseFile } = await render();
    settings.uploadLogo.mockResolvedValue('c-1/logo');
    settings.logoUrl.mockResolvedValue('https://ejemplo.invalid/logo-firmado');

    await chooseFile(new File(['png'], 'logo.png', { type: 'image/png' }));

    expect(settings.uploadLogo).toHaveBeenCalledWith('c-1', expect.any(File));
    expect(element.querySelector('img')?.getAttribute('src')).toBe('https://ejemplo.invalid/logo-firmado');
    expect(element.querySelector('[role="status"]')?.textContent?.trim()).toBe(
      SETTINGS_TEXTS.header.logoUploaded,
    );
  });
});
