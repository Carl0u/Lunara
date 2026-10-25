import { TestBed } from '@angular/core/testing';
import type { Marca, NuevaMarca } from './models';
import type { OpcionPaleta } from './palette';
import { ToothPanel } from './tooth-panel';

async function render(diente = 36, marcas: Marca[] = []) {
  TestBed.configureTestingModule({ imports: [ToothPanel] });
  const fixture = TestBed.createComponent(ToothPanel);
  fixture.componentRef.setInput('diente', diente);
  fixture.componentRef.setInput('marcas', marcas);
  const marked: NuevaMarca[][] = [];
  const ranges: OpcionPaleta[] = [];
  fixture.componentInstance.marked.subscribe((m) => marked.push(m));
  fixture.componentInstance.rangeStarted.subscribe((o) => ranges.push(o));
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const click = async (selector: string) => {
    element.querySelector<HTMLElement>(selector)?.click();
    await fixture.whenStable();
  };
  const face = (name: string) => click(`button[aria-label="Cara ${name}"]`);
  return { fixture, element, marked, ranges, click, face };
}

describe('ToothPanel', () => {
  it('caries y obturado esperan a que se elija una cara', async () => {
    const { element, marked, click } = await render();
    const caries = element.querySelector<HTMLButtonElement>('[data-opcion="caries"]');
    expect(caries?.disabled).toBe(true);
    await click('[data-opcion="caries"]');
    expect(marked).toHaveLength(0);
  });

  it('marca una caries por cada cara elegida (MOD) en un solo toque', async () => {
    const { element, marked, click, face } = await render(36);
    await face('mesial');
    await face('oclusal o incisal');
    await face('distal');
    expect(element.querySelector('[data-testid="caras-elegidas"]')?.textContent).toContain('M · O · D');

    await click('[data-opcion="caries"]');

    expect(marked).toEqual([
      [
        { diente: 36, cara: 'mesial', simbolo: 'caries' },
        { diente: 36, cara: 'oclusal', simbolo: 'caries' },
        { diente: 36, cara: 'distal', simbolo: 'caries' },
      ],
    ]);
    expect(element.querySelector('[data-testid="caras-elegidas"]')?.textContent).toContain('ninguna');
  });

  it('un símbolo de diente completo se marca con un toque y lleva su estado', async () => {
    const { marked, click } = await render(46);
    await click('[data-opcion="corona-realizado"]');
    expect(marked).toEqual([[{ diente: 46, simbolo: 'corona', estado: 'realizado' }]]);
  });

  it('cada opción de la paleta nombra su estado, no solo su color (lector de pantalla)', async () => {
    const { element } = await render(46);
    const label = (id: string) => element.querySelector(`[data-opcion="${id}"]`)?.getAttribute('aria-label');
    expect(label('endodoncia-por_hacer')).toBe('Endodoncia, por hacer');
    expect(label('endodoncia-realizado')).toBe('Endodoncia, realizado');
    expect(label('caries')).toBe('Caries');
  });

  it('al abrir, el foco va al título del panel', async () => {
    const { fixture, element } = await render(46);
    await fixture.whenStable();
    expect(document.activeElement).toBe(element.querySelector('#panel-diente-titulo'));
  });

  it('la prótesis fija pide el diente final en lugar de marcar', async () => {
    const { marked, ranges, click } = await render(14);
    await click('[data-opcion="protesis_fija-por_hacer"]');
    expect(marked).toHaveLength(0);
    expect(ranges.map((r) => r.id)).toEqual(['protesis_fija-por_hacer']);
  });

  it('en un superior la cara lingual se llama P (palatina); en un inferior, L', async () => {
    const superior = await render(16);
    expect(superior.element.textContent).toContain('P');
    TestBed.resetTestingModule();
    const inferior = await render(46);
    const iniciales = Array.from(inferior.element.querySelectorAll('button[aria-pressed]')).map((b) => b.textContent?.trim());
    expect(iniciales).toEqual(['V', 'M', 'O', 'D', 'L']);
  });
});
