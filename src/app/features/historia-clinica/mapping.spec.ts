import {
  antecedentesActuales,
  columna,
  estadoFirma,
  fromRow,
  historiaVacia,
  toRow,
} from './mapping';
import type { DatosHistoria, FirmaDeclaracion, HistoriaRow } from './models';

/** Las columnas que la app puede escribir (grant de la migración 20261025100000). */
const COLUMNAS = [
  'motivo_consulta',
  'enfermedad_actual',
  'signos_vitales',
  'hipertension',
  'diabetes',
  'epilepsia',
  'hepatitis',
  'trastornos_gastrointestinales',
  'problemas_cicatrizacion',
  'vih_sida',
  'embarazada',
  'tratamiento_medico',
  'tratamiento_medico_detalle',
  'enfermedad_importante',
  'enfermedad_importante_detalle',
  'alergias',
  'alergias_detalle',
  'enfermedades_cardiacas',
  'enfermedades_cardiacas_detalle',
  'antecedentes_familiares',
  'labios',
  'mejillas',
  'maxilar_superior',
  'maxilar_inferior',
  'lengua',
  'paladar',
  'piso',
  'carrillos',
  'glandulas_salivales',
  'atm',
  'ganglios',
  'examen_observaciones',
  'placa',
  'calculo',
  'gingivitis',
  'enfermedad_periodontal',
  'mala_oclusion',
  'fluorosis',
  'total_dientes',
];

/** Las claves de `app.antecedentes_de`: lo que la base copia al firmar. */
const FIRMADAS = [
  'hipertension',
  'diabetes',
  'epilepsia',
  'hepatitis',
  'trastornos_gastrointestinales',
  'problemas_cicatrizacion',
  'vih_sida',
  'embarazada',
  'tratamiento_medico',
  'tratamiento_medico_detalle',
  'enfermedad_importante',
  'enfermedad_importante_detalle',
  'alergias',
  'alergias_detalle',
  'enfermedades_cardiacas',
  'enfermedades_cardiacas_detalle',
  'antecedentes_familiares',
];

function datos(cambios: Partial<DatosHistoria> = {}): DatosHistoria {
  return { ...historiaVacia(), ...cambios };
}

function firmaDe(d: DatosHistoria): FirmaDeclaracion {
  return { id: 'f', firmadoEn: '', autora: null, antecedentes: antecedentesActuales(d), url: null };
}

describe('columna', () => {
  it('pasa de camelCase al nombre de la columna', () => {
    expect(columna('tratamientoMedicoDetalle')).toBe('tratamiento_medico_detalle');
    expect(columna('vihSida')).toBe('vih_sida');
    expect(columna('atm')).toBe('atm');
  });
});

describe('toRow', () => {
  it('escribe exactamente las columnas que la base permite', () => {
    expect(Object.keys(toRow(historiaVacia())).sort()).toEqual([...COLUMNAS].sort());
  });

  it('guarda los textos vacíos como null y quita espacios sobrantes', () => {
    const fila = toRow(datos({ motivoConsulta: '  Dolor en molar  ', signosVitales: '   ' }));
    expect(fila['motivo_consulta']).toBe('Dolor en molar');
    expect(fila['signos_vitales']).toBeNull();
  });

  it('deja sin responder lo que no se respondió (no lo convierte en No)', () => {
    expect(toRow(historiaVacia())['diabetes']).toBeNull();
  });

  it('solo guarda "Especifique" cuando la respuesta es Sí', () => {
    expect(
      toRow(datos({ alergias: true, alergiasDetalle: 'Penicilina' }))['alergias_detalle'],
    ).toBe('Penicilina');
    expect(
      toRow(datos({ alergias: false, alergiasDetalle: 'Penicilina' }))['alergias_detalle'],
    ).toBeNull();
    expect(
      toRow(datos({ alergias: null, alergiasDetalle: 'Penicilina' }))['alergias_detalle'],
    ).toBeNull();
  });
});

describe('fromRow', () => {
  it('vuelve a los mismos datos que se guardaron', () => {
    const original = datos({
      motivoConsulta: 'Control',
      hipertension: false,
      alergias: true,
      alergiasDetalle: 'Látex',
      placa: 2,
      enfermedadPeriodontal: 'moderada',
      totalDientes: 28,
    });
    const row = { id: 'h', ...toRow(original) } as unknown as HistoriaRow;
    expect(fromRow(row)).toEqual(original);
  });
});

describe('estadoFirma', () => {
  it('sin firma, la declaración está pendiente', () => {
    expect(estadoFirma(null, historiaVacia())).toBe('sin-firma');
  });

  it('la foto tiene las mismas claves que guarda la base al firmar', () => {
    expect(Object.keys(antecedentesActuales(historiaVacia())).sort()).toEqual([...FIRMADAS].sort());
  });

  it('sigue vigente si solo cambia algo que no se firma (motivo, examen, indicadores)', () => {
    const firmados = datos({ hipertension: false });
    const despues = datos({
      hipertension: false,
      motivoConsulta: 'Otro',
      placa: 3,
      labios: 'Normal',
    });
    expect(estadoFirma(firmaDe(firmados), despues)).toBe('vigente');
  });

  it('pide firmar de nuevo si cambia un antecedente o su detalle (D-052)', () => {
    const firmados = datos({ alergias: true, alergiasDetalle: 'Penicilina' });
    expect(estadoFirma(firmaDe(firmados), datos({ alergias: false }))).toBe('desactualizada');
    expect(
      estadoFirma(firmaDe(firmados), datos({ alergias: true, alergiasDetalle: 'Látex' })),
    ).toBe('desactualizada');
    expect(
      estadoFirma(firmaDe(firmados), { ...firmados, antecedentesFamiliares: 'Diabetes (madre)' }),
    ).toBe('desactualizada');
  });

  it('un espacio de más no cuenta como cambio', () => {
    const firmados = datos({ alergias: true, alergiasDetalle: 'Penicilina' });
    expect(
      estadoFirma(firmaDe(firmados), datos({ alergias: true, alergiasDetalle: 'Penicilina ' })),
    ).toBe('vigente');
  });
});
