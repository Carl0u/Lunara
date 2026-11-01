import { describirEntrada } from './describe';
import type { EntradaAuditoria } from './models';

function entrada(cambios: Partial<EntradaAuditoria>): EntradaAuditoria {
  return {
    id: 1,
    registradoEn: '2026-10-26T15:00:00+00:00',
    usuaria: 'Od. Principal (demo)',
    paciente: null,
    tabla: 'paciente',
    accion: 'abrir',
    detalle: null,
    ...cambios,
  };
}

describe('describirEntrada', () => {
  it('nombra los campos cambiados de la historia con las palabras de la pantalla', () => {
    const texto = describirEntrada(
      entrada({
        tabla: 'historia_clinica',
        accion: 'editar',
        detalle: {
          alergias: { antes: null, despues: true },
          alergias_detalle: { antes: null, despues: 'Látex' },
          motivo_consulta: { antes: null, despues: 'Dolor' },
          total_dientes: { antes: null, despues: 28 },
        },
      }),
    );
    expect(texto).toBe(
      'Cambió la historia clínica: Alergias, Especifique (Alergias), Motivo de consulta, Total de dientes',
    );
  });

  it('nombra los campos cambiados del paciente', () => {
    expect(
      describirEntrada(
        entrada({ accion: 'editar', detalle: { celular: {}, numero_documento: {} } }),
      ),
    ).toBe('Cambió los datos del paciente: celular, documento');
  });

  it('describe la marca del odontograma como el odontograma', () => {
    expect(
      describirEntrada(
        entrada({
          tabla: 'odontograma_registro',
          accion: 'marcar',
          detalle: { diente: 46, simbolo: 'corona', estado: 'por_hacer' },
        }),
      ),
    ).toBe('Marcó en el odontograma: Corona (por hacer) en 46');
    expect(
      describirEntrada(
        entrada({
          tabla: 'odontograma_registro',
          accion: 'marcar',
          detalle: { diente: 16, cara: 'oclusal', simbolo: 'caries' },
        }),
      ),
    ).toBe('Marcó en el odontograma: Caries en 16 (O)');
  });

  it('describe crear, anular, firmar y abrir', () => {
    expect(describirEntrada(entrada({ accion: 'crear' }))).toBe('Registró al paciente');
    expect(describirEntrada(entrada({ accion: 'crear', tabla: 'historia_clinica' }))).toBe(
      'Creó la historia clínica',
    );
    expect(
      describirEntrada(
        entrada({ accion: 'anular', tabla: 'odontograma_registro', detalle: { diente: 16 } }),
      ),
    ).toBe('Anuló una marca del odontograma en el 16');
    expect(describirEntrada(entrada({ accion: 'firmar', tabla: 'firma' }))).toBe(
      'El paciente firmó la declaración',
    );
    expect(describirEntrada(entrada({ accion: 'abrir' }))).toBe('Abrió la ficha');
  });

  it('describe los cambios de usuarias con el nombre de la afectada', () => {
    const usuaria = (accion: EntradaAuditoria['accion'], detalle: Record<string, unknown>) =>
      describirEntrada(entrada({ tabla: 'usuario', accion, detalle }));
    expect(usuaria('crear', { nombre: 'Od. Ana' })).toBe('Creó la usuaria Od. Ana');
    expect(usuaria('restablecer', { nombre: 'Od. Ana' })).toBe(
      'Restableció la contraseña de Od. Ana',
    );
    expect(usuaria('desactivar', { nombre: 'Od. Ana' })).toBe('Desactivó a Od. Ana');
    expect(usuaria('reactivar', { nombre: 'Od. Ana' })).toBe('Reactivó a Od. Ana');
    expect(usuaria('cambiar_contrasena', { nombre: 'Od. Ana' })).toBe('Cambió su contraseña');
    expect(usuaria('editar', { nombre: { antes: 'Ana', despues: 'Od. Ana' } })).toBe(
      'Cambió su nombre (antes «Ana»)',
    );
  });
});
