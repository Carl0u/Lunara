import { TestBed } from '@angular/core/testing';
import { AppError } from '../../core/app-error';
import { ClinicSettingsService } from './clinic-settings-service';
import type { Servicio } from './models';
import { ServicesList } from './services-list';
import { SETTINGS_TEXTS } from './texts';

const SERVICIOS: Servicio[] = [
  { id: 's1', nombre: 'Endodoncia', activo: true, orden: 1 },
  { id: 's2', nombre: 'Blanqueamiento dental', activo: true, orden: 2 },
];

async function render() {
  const settings = { addService: vi.fn(), updateService: vi.fn() };
  TestBed.configureTestingModule({
    imports: [ServicesList],
    providers: [{ provide: ClinicSettingsService, useValue: settings }],
  });
  const fixture = TestBed.createComponent(ServicesList);
  fixture.componentRef.setInput('servicios', SERVICIOS);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const button = (name: string) =>
    Array.from(element.querySelectorAll('button')).find(
      (b) => b.getAttribute('aria-label') === name || b.textContent?.trim() === name,
    ) as HTMLButtonElement;
  const typeNew = (value: string) => {
    const input = element.querySelector<HTMLInputElement>('#servicio-nuevo');
    if (!input) throw new Error('Falta el campo de servicio nuevo');
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  return { settings, fixture, element, button, typeNew };
}

describe('ServicesList', () => {
  it('agrega un servicio al final de la lista', async () => {
    const { settings, fixture, element, button, typeNew } = await render();
    settings.addService.mockResolvedValue({
      id: 's3',
      nombre: 'Prótesis dental',
      activo: true,
      orden: 3,
    });

    typeNew('  Prótesis dental ');
    button(SETTINGS_TEXTS.services.add).click();
    await fixture.whenStable();

    expect(settings.addService).toHaveBeenCalledWith('Prótesis dental', 3);
    expect(element.textContent).toContain('Prótesis dental');
  });

  it('avisa si el servicio ya existe y no lo agrega', async () => {
    const { settings, fixture, element, button, typeNew } = await render();
    settings.addService.mockRejectedValue(new AppError('duplicate'));

    typeNew('Endodoncia');
    button(SETTINGS_TEXTS.services.add).click();
    await fixture.whenStable();

    expect(element.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      SETTINGS_TEXTS.services.duplicate,
    );
  });

  it('no envía un nombre vacío', async () => {
    const { settings, fixture, element, button, typeNew } = await render();

    typeNew('   ');
    button(SETTINGS_TEXTS.services.add).click();
    await fixture.whenStable();

    expect(settings.addService).not.toHaveBeenCalled();
    expect(element.querySelector('[role="alert"]')?.textContent?.trim()).toBe(
      SETTINGS_TEXTS.services.nameRequired,
    );
  });

  it('desactiva un servicio sin borrarlo y lo marca como inactivo', async () => {
    const { settings, fixture, element, button } = await render();
    settings.updateService.mockResolvedValue({ ...SERVICIOS[0], activo: false });

    button(`${SETTINGS_TEXTS.services.deactivate} Endodoncia`).click();
    await fixture.whenStable();

    expect(settings.updateService).toHaveBeenCalledWith('s1', { activo: false });
    expect(element.textContent).toContain(SETTINGS_TEXTS.services.inactive);
    expect(button(`${SETTINGS_TEXTS.services.activate} Endodoncia`)).toBeTruthy();
  });
});
