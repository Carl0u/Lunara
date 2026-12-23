# Dominio clínico: historia clínica, odontograma, agenda

Fuente: `docs/referencia/HISTORIA_CLINICA.docx`, `historia-clinica-texto.md`, `odontograma-word.png` y `simbologia-odontograma.png`.
Regla (D-015, D-016, L-001): **fidelidad al Word**. Todo campo, texto o símbolo que no esté en la referencia es una propuesta (P-) y no se implementa sin confirmación.

## Historia clínica: campos en el orden del Word

1. **Encabezado del PDF:** nombre de la odontóloga principal + "DENTAL STUDIO" y logo (configurables en `clinica`). Título "HISTORIA CLÍNICA". Lugar y fecha: "SANTA ROSA, dd/mm/aaaa".
2. **Datos del paciente:** nombres y apellidos, fecha de nacimiento, edad (calculada), C.I., profesión/actividad, celular.
3. **Motivo de consulta:** texto libre.
4. **Enfermedad o problema actual:** texto libre.
5. **Signos vitales:** el Word tiene una sola línea libre. No dividir en subcampos sin confirmarlo.
6. **Leyenda:** "Estimado(a) paciente, este cuestionario tiene el tenor de una 'Declaración Jurada'".
7. **Antecedentes personales (Sí/No):**
   - Hipertensión arterial
   - Diabetes
   - Epilepsia
   - Hepatitis
   - Trastornos gastrointestinales
   - Problemas al cicatrizar heridas
   - VIH/SIDA
   - ¿Está usted embarazada?
   - ¿Está bajo tratamiento médico? (Especifique)
   - ¿Sufre de alguna enfermedad importante? (Especifique)
   - "Alegias" (Especifique). Así está escrito en el Word; se muestra "Alergias" (D-044).
   - Enfermedades cardíacas (Especifique)

   Los que dicen "Especifique" llevan un texto que aparece cuando la respuesta es "Sí".
8. **Antecedentes familiares:** texto libre.
9. **Declaración, firmada por el paciente en el iPad (D-013):** "Declaro que he contestado todas las preguntas con honestidad y según mi conocimiento. Asimismo, he sido informado que los datos suministrados quedan reservados en la presente Historia Clínica y amparados en secreto profesional."
10. **Examen del sistema estomatognático:** labios, mejillas, maxilar superior, maxilar inferior, lengua, paladar, piso, carrillos, glándulas salivales, ATM, ganglios (cada uno con una nota corta) y una línea de observaciones.
11. **Odontograma:** ver abajo.
12. **Indicadores:**
    - Placa 0-1-2-3
    - Cálculo 0-1-2-3
    - Gingivitis 0-1
    - Enfermedad periodontal: leve, moderada o severa
    - Mala oclusión (texto)
    - Fluorosis (texto)
    - Total de dientes (número)
13. **Evolución del tratamiento:** tabla con Fecha | Descripción | Odontólogo | Firma paciente, y encabezado con paciente y N° de historia.

## Odontograma

- **Notación FDI:**
  - Permanentes superiores: 18 a 11 y 21 a 28. Permanentes inferiores: 48 a 41 y 31 a 38.
  - Temporales superiores: 55 a 51 y 61 a 65. Temporales inferiores: 85 a 81 y 71 a 75.
- **Forma de cada diente:**
  - Permanentes: un cuadro dividido en 5 caras (vestibular, lingual o palatina, mesial, distal, oclusal o incisal).
  - Temporales: un círculo dividido en 5 caras.
  - Las etiquetas VESTIBULAR y LINGUAL van como en la imagen.
- **Simbología** (copiar formas y colores de `simbologia-odontograma.png`; si un color no se distingue, preguntar):

| Símbolo | Significado | Color indicado en la referencia |
|---|---|---|
| Asterisco | Sellante necesario | Rojo |
| Asterisco | Sellante realizado | Azul |
| X | Extracción indicada | Rojo |
| X | Pérdida por caries | Azul |
| Círculo con X | Pérdida (otra causa) | Ver imagen |
| Triángulo | Endodoncia | Ver imagen |
| Cuadro---cuadro | Prótesis fija | Ver imagen |
| (-----) | Prótesis removible | Ver imagen |
| Doble línea | Prótesis total | Ver imagen |
| Cuadro doble | Corona | Ver imagen |
| Círculo | Obturado | Azul |
| Círculo | Caries | Rojo |

- **Convención de color:** rojo = hallazgo o por hacer; azul = realizado o existente.
- **Caries y obturaciones** son un **círculo** rojo o azul sobre la cara del diente, como en el Word (D-037, D-071). No se pinta la cara.
- **Ajustes confirmados (D-037):** arcada superior completa, rótulo 82 corregido, sin filas de movilidad ni recesión.
- **Interacción (D-078):** primero el símbolo en la paleta fija, luego el diente y, en caries y obturado, la cara. Prótesis: símbolo, diente inicial, diente final. Máximo 3 toques por hallazgo, sin depender de hover. Cada marca se guarda al momento y se puede deshacer.
- **Endodoncia, corona y prótesis realizadas:** rojo y azul según D-046a; la odontóloga lo tiene que validar (Q-023).
- **Persistencia:** cada marca es un registro nuevo en `odontograma_registro` (diente, cara, símbolo, estado, autora, fecha). El estado actual es el último registro de cada diente y cara. No se hace UPDATE ni DELETE.

## Aviso de antecedentes (D-068)

- Se ve en todas las pestañas de la ficha: alergias, enfermedades y tratamiento con respuesta Sí, con su detalle.
- Es solo un aviso: no bloquea ni interpreta nada.

## Evoluciones y firmas

- **Contenido:** fecha, descripción, odontóloga (la sesión activa, no se escribe a mano) y la firma del paciente en un canvas táctil.
- **Una evolución firmada no cambia.** Una corrección es una evolución nueva con `corrige_a` apuntando a la original.
- **Fecha:** real, no futura y no mayor a un año (D-075).
- **Al confirmar la firma,** la cita de hoy de ese paciente pasa a atendida (D-070), en la misma transacción.
- **Cada firma** guarda la imagen en Storage, la fecha y hora, quién atendió, y (desde la fase 2) un hash SHA-256 del registro.

## Agenda

- **Estados de una cita:** agendada, atendida, cancelada, no asistió (sin "confirmada"; ver `docs/requisitos.md` RF-13).
- **Duración:** por defecto un turno de 30 min; en la agenda interna se puede alargar en múltiplos de 30 min (RF-11). Sin citas en la pausa de almuerzo configurada. No hay duraciones por servicio (D-028). No puede haber dos citas solapadas en la clínica.
- **Agenda única (D-033):** una sola agenda para la clínica, 1 paciente por turno de 30 min, sin asignar citas a una odontóloga. El paciente elige el servicio de una lista (D-021). La odontóloga que atendió se registra al llenar la evolución.

## Usuarios y permisos (D-032)

- Un solo nivel de permisos: las dos odontólogas pueden hacer todo, incluida la facturación.
- Cada una entra con su propio usuario; nunca hay cuentas compartidas.
- La cuenta marcada como propietaria (`usuario.es_propietaria`) no puede ser desactivada por nadie, ni por ella misma.
