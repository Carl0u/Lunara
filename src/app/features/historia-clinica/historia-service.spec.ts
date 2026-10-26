import { TestBed } from '@angular/core/testing';
import { isAppError } from '../../core/app-error';
import { SUPABASE, type LunaraSupabaseClient } from '../../core/supabase';
import { HistoriaService } from './historia-service';
import { historiaVacia } from './mapping';
import type { HistoriaClinica } from './models';

interface Respuesta {
  data: unknown;
  error: unknown;
}

/** Consulta encadenable de supabase-js que responde, en orden, con las respuestas dadas. */
function fakeSupabase(respuestas: Respuesta[]) {
  const llamadas: { metodo: string; args: unknown[] }[] = [];
  const query: Record<string, unknown> = {};
  for (const metodo of ['select', 'insert', 'update', 'eq', 'is']) {
    query[metodo] = vi.fn((...args: unknown[]) => {
      llamadas.push({ metodo, args });
      return query;
    });
  }
  const responder = vi.fn(() => Promise.resolve(respuestas.shift()));
  query['single'] = responder;
  query['maybeSingle'] = responder;
  const client = {
    from: vi.fn(() => query),
    storage: {
      from: vi.fn(() => ({
        createSignedUrl: vi.fn(() => Promise.resolve({ data: { signedUrl: 'https://firma' } })),
      })),
    },
  };
  return { client, llamadas, responder };
}

function setup(respuestas: Respuesta[]) {
  const fake = fakeSupabase(respuestas);
  TestBed.configureTestingModule({
    providers: [{ provide: SUPABASE, useValue: fake.client as unknown as LunaraSupabaseClient }],
  });
  return { service: TestBed.inject(HistoriaService), ...fake };
}

const ABIERTA: HistoriaClinica = {
  id: 'h-1',
  fechaApertura: '2026-10-25',
  version: '2026-10-25T20:00:00.123456+00:00',
  datos: historiaVacia(),
};
const FILA = {
  id: 'h-1',
  fecha_apertura: '2026-10-25',
  actualizado_en: '2026-10-25T21:00:00+00:00',
};
const FIRMA = { id: 'f-1', ruta: 'c/p/f-1.png', antecedentes: {}, firmado_en: '', autora: null };
const SIN_RED = { message: 'Failed to fetch' };

describe('HistoriaService.save', () => {
  it('guarda solo si la historia sigue en la versión con que se abrió', async () => {
    const { service, llamadas } = setup([{ data: FILA, error: null }]);
    const guardada = await service.save('p-1', ABIERTA, historiaVacia());
    expect(llamadas).toContainEqual({ metodo: 'eq', args: ['actualizado_en', ABIERTA.version] });
    expect(guardada.version).toBe(FILA.actualizado_en);
  });

  it('una historia nunca editada se compara con actualizado_en vacío', async () => {
    const { service, llamadas } = setup([{ data: FILA, error: null }]);
    await service.save('p-1', { ...ABIERTA, version: null }, historiaVacia());
    expect(llamadas).toContainEqual({ metodo: 'is', args: ['actualizado_en', null] });
  });

  it('si otro dispositivo guardó antes, no sobrescribe: avisa el conflicto', async () => {
    const { service } = setup([{ data: null, error: null }]);
    await expect(service.save('p-1', ABIERTA, historiaVacia())).rejects.toSatisfy((e) =>
      isAppError(e, 'conflict'),
    );
  });

  it('si otro dispositivo la abrió primero, también es un conflicto', async () => {
    const { service } = setup([{ data: null, error: { code: '23505' } }]);
    await expect(service.save('p-1', null, historiaVacia())).rejects.toSatisfy((e) =>
      isAppError(e, 'conflict'),
    );
  });
});

describe('HistoriaService.registerDeclaration', () => {
  const SUBIDA = { id: 'f-1', ruta: 'c/p/f-1.png' };

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('reintenta solo si se cortó la conexión, con el mismo id', async () => {
    const { service, llamadas } = setup([
      { data: null, error: SIN_RED },
      { data: FIRMA, error: null },
    ]);
    const registro = service.registerDeclaration('p-1', SUBIDA);
    await vi.runAllTimersAsync();
    expect((await registro).id).toBe('f-1');
    const inserts = llamadas.filter((l) => l.metodo === 'insert');
    expect(inserts).toHaveLength(2);
    expect(inserts.every((l) => (l.args[0] as { id: string }).id === 'f-1')).toBe(true);
  });

  it('si un intento anterior sí llegó, devuelve esa firma sin duplicarla', async () => {
    const { service } = setup([
      { data: null, error: { code: '23505' } },
      { data: FIRMA, error: null },
    ]);
    expect((await service.registerDeclaration('p-1', SUBIDA)).id).toBe('f-1');
  });

  it('deja de reintentar tras tres intentos sin conexión', async () => {
    const { service, responder } = setup([
      { data: null, error: SIN_RED },
      { data: null, error: SIN_RED },
      { data: null, error: SIN_RED },
    ]);
    const registro = service.registerDeclaration('p-1', SUBIDA);
    const resultado = expect(registro).rejects.toSatisfy((e) => isAppError(e, 'offline'));
    await vi.runAllTimersAsync();
    await resultado;
    expect(responder).toHaveBeenCalledTimes(3);
  });
});
