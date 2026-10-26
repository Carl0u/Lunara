import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { formatIsoDate, provideRegionalSettings, todayIso } from './regional';

describe('todayIso', () => {
  it('da la fecha de Ecuador aunque en UTC ya sea el día siguiente', () => {
    expect(todayIso(new Date('2026-10-25T03:00:00Z'))).toBe('2026-10-24');
    expect(todayIso(new Date('2026-10-25T05:00:00Z'))).toBe('2026-10-25');
  });
});

describe('formatIsoDate', () => {
  it('muestra una fecha sin hora como dd/mm/aaaa, sin correrla un día', () => {
    expect(formatIsoDate('2026-10-25')).toBe('25/10/2026');
    expect(formatIsoDate('1990-01-01')).toBe('01/01/1990');
  });
});

@Component({
  imports: [DatePipe, CurrencyPipe],
  template:
    '<span id="date">{{ date() | date }}</span><span id="amount">{{ amount() | currency }}</span>',
})
class RegionalHost {
  readonly date = input.required<Date>();
  readonly amount = input.required<number>();
}

async function render(date: Date, amount = 0): Promise<HTMLElement> {
  const fixture = TestBed.createComponent(RegionalHost);
  fixture.componentRef.setInput('date', date);
  fixture.componentRef.setInput('amount', amount);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('provideRegionalSettings', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRegionalSettings()] });
  });

  it('formatea las fechas como dd/mm/aaaa', async () => {
    const element = await render(new Date('2026-03-05T15:00:00Z'));
    expect(element.querySelector('#date')?.textContent).toBe('05/03/2026');
  });

  it('usa la hora de Ecuador: las 23:30 del 24/10 siguen siendo 24/10 aunque en UTC ya sea 25/10', async () => {
    const element = await render(new Date('2026-10-25T04:30:00Z'));
    expect(element.querySelector('#date')?.textContent).toBe('24/10/2026');
  });

  it('muestra los montos en dólares con el formato de Ecuador', async () => {
    const element = await render(new Date(), 19.99);
    const text = element.querySelector('#amount')?.textContent ?? '';
    expect(text).toContain('$');
    expect(text).toContain('19,99');
  });
});
