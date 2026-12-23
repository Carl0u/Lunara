# Requisitos — Lunara (copia de la v0.2 del documento de alcance, 2026-10-24; actualizada con D-040 a D-079)

> Alcance aprobado del producto. Un RF **vigente** (que no esté marcado "Propuesto", "Por confirmar" ni "Eliminado") está aprobado y se puede implementar en su fase.
> Si algo aquí contradice a `memory.md`, manda `memory.md`. Si cambia una decisión, actualiza este archivo en la misma tarea.
> Fases: **Demo** (~1 semana, datos ficticios) · **F2** piloto con datos reales · **F3** facturación SRI · **F4** producto comercial.

## Requisitos funcionales

### Acceso y usuarios
| ID | Requisito | Fase |
|---|---|---|
| RF-01 | Inicio de sesión con **usuario** y contraseña, no correo (D-017). La sesión sigue abierta al cerrar la app (D-040) y se cierra tras 4 h sin actividad (D-055). Sin PIN (D-069). | Demo |
| RF-02 | Un solo nivel de permisos: las dos odontólogas pueden hacer todo, cada una con su propio usuario (D-032). | Demo |
| RF-03 | Cualquier usuaria crea y desactiva usuarios y restablece contraseñas. La cuenta de la propietaria no se puede desactivar (ni por ella misma). Un usuario nunca se borra. Hecho antes de tiempo (D-065). | Demo |
| RF-04 | Configuración de la clínica: nombre comercial, logo, dirección, teléfono, horario de atención semanal y pausa de almuerzo. | Demo |

### Pacientes
| ID | Requisito | Fase |
|---|---|---|
| RF-05 | Registro: nombres y apellidos, cédula, fecha de nacimiento (edad calculada), profesión/actividad, celular, correo opcional y canal de llegada (WhatsApp, llamada, Instagram, agenda online, referido). Aviso sin bloquear si el dígito verificador de la cédula no cuadra, más pasaporte y "sin documento" (D-042). | Demo |
| RF-06 | Búsqueda por nombre, cédula o celular, con paginación (10, 25 o 50) y filtros de orden y estado (D-073). | Demo |
| RF-07 | Ficha única: datos, citas, historia clínica, odontograma, evoluciones y adjuntos. | Demo |
| RF-08 | Número de historia clínica correlativo, asignado automáticamente por clínica (D-041). | Demo |
| RF-09 | Adjuntos por paciente: radiografías, fotos y PDFs. | F2 |

### Agenda
| ID | Requisito | Fase |
|---|---|---|
| RF-10 | Agenda única de la clínica (D-033), vista de día y semana, responsive en iPad, tablet, PC y celular. | Demo |
| RF-11 | Crear cita con paciente, servicio, fecha y hora. Duración por defecto: un turno de 30 min; en la agenda interna se puede alargar en múltiplos de 30 min (ocupa varios turnos). Sin duraciones por servicio (D-028). Solo dentro del horario configurado y fuera de la pausa de almuerzo (D-045). | Demo |
| RF-12 | 1 paciente por turno: no puede haber dos citas en el mismo turno en la clínica (D-033). | Demo |
| RF-13 | Estados de la cita: agendada, atendida, cancelada, no asistió. No hay "confirmada" (no existe flujo de confirmación). | Demo |
| RF-14 | Reprogramar y cancelar. La odontóloga que atendió queda registrada al llenar la evolución. | Demo |
| RF-15 | Lista de servicios (solo nombres), editable, compartida por agenda, reserva y landing. Lista inicial (D-035): Ortodoncia preventiva · Restauraciones dentales · Blanqueamiento dental · Extracciones simples y de muelas del juicio · Prótesis dental · Endodoncia · Diseño de sonrisa · Ortodoncia convencional y especializada. | Demo |
| RF-16 | La reserva online usa el horario configurable: hoy lunes a sábado 9:00–17:30, sin citas de 12:00 a 13:00 (D-034). Días cerrados: pospuestos (D-036). | F2 |

### Landing y reserva online
| ID | Requisito | Fase |
|---|---|---|
| RF-17 | Landing (SPA) con contenido editable desde el panel (textos, fotos, servicios, horario, ubicación, redes). Prerenderizada para SEO. Enlace en la bio de Instagram y en la respuesta automática de WhatsApp Business (D-020, D-027). | F2 |
| RF-18 | Reserva integrada: el paciente elige el servicio de una lista desplegable (no la odontóloga), ve turnos libres de 30 min dentro del horario y reserva con nombre, cédula y celular. Queda agendada directamente (D-019, D-021, D-030). | F2 |
| RF-19 | Antes de enviar, el paciente acepta la política de tratamiento de datos (LOPDP). | F2 |
| ~~RF-20~~ | Eliminado: antecedentes antes de la cita (D-023). | — |
| RF-55 | La reserva entra a la agenda única sin asignarse a ninguna odontóloga (D-033). | F2 |
| RF-56 | Protección contra reservas falsas: Cloudflare Turnstile y límite por IP (D-027). | F2 |

### Recordatorios
| ID | Requisito | Fase |
|---|---|---|
| RF-21 | Comprobante de reserva en pantalla con botón "Agregar al calendario" (.ics). No se pide correo (D-024). | F2 |
| RF-22 | Un solo recordatorio el día anterior, en horario de oficina: "Hola [nombre], te recordamos tu cita en [clínica] mañana a las [hora]. Si no puedes asistir, responde este mensaje." Envío automático por la API oficial de WhatsApp (pg_cron + Edge Function). En la demo, con el número de prueba de Meta, **al final y solo si el núcleo está listo** (D-025, D-029). | Demo |
| RF-23 | Producción: coexistencia con el número de la clínica migrado a WhatsApp Business. Respaldo: lista "Recordatorios de mañana" con botón wa.me, donde también aparecen los envíos fallidos. | F2 |
| RF-24 | Las plantillas solo llevan nombre, fecha, hora y clínica; nunca datos clínicos. | Demo |
| RF-25 | Se registra el consentimiento del paciente para recibir WhatsApp. | F2 |

### Historia clínica (fiel al Word, D-015; detalle en `.claude/rules/dominio-clinico.md`)
| ID | Requisito | Fase |
|---|---|---|
| RF-26 | Encabezado: lugar y fecha, motivo de consulta, enfermedad o problema actual, signos vitales (una línea libre). | Demo |
| RF-27 | Antecedentes personales Sí/No con "especifique" donde el Word lo tiene ("Alegias" se muestra como "Alergias", D-044), y antecedentes familiares. | Demo |
| RF-28 | Aviso de antecedentes visible en toda la ficha: alergias, enfermedades y tratamiento con respuesta Sí. No bloquea nada (D-068, reemplaza a D-043). | Demo |
| RF-29 | Declaración de veracidad y protección de datos firmada por el paciente con el dedo en el iPad (D-013). Si cambian los antecedentes, pide firma nueva y conserva la anterior (D-052). Un punto no vale como firma (D-075). | Demo |
| RF-30 | Examen del sistema estomatognático con sus 11 elementos y observaciones. | Demo |
| RF-31 | Indicadores: placa 0–3, cálculo 0–3, gingivitis 0–1, enfermedad periodontal (leve/moderada/severa), mala oclusión, fluorosis, total de dientes. | Demo |
| ~~RF-32~~ | Eliminado: CIE-10 y "planes" del 033. El CPO/ceo se calcula por dentro solo para el reporte (D-026). | — |
| RF-33 | PDF con el mismo encabezado y estructura del Word (sirve para la copia en 48 h del AM 5216). | Demo |

### Odontograma (D-016, D-037)
| ID | Requisito | Fase |
|---|---|---|
| RF-34 | Permanentes 11–48 y temporales 51–85 (FDI) con la disposición del Word; arcada superior completa y rótulo 82 corregido. | Demo |
| RF-35 | Simbología completa del Word; rojo = por hacer, azul = realizado. Caries y obturado son círculos sobre la cara (D-071). Detalle de colores, prótesis y marcas que coexisten en D-046; tratamientos ya realizados, por validar en Q-023. | Demo |
| ~~RF-36~~ | Eliminado: filas de movilidad y recesión. | — |
| RF-37 | Marcar un hallazgo en máximo 3 toques: diente, cara y símbolo en este orden: símbolo, diente y, en caries y obturado, la cara. Prótesis de varios dientes: símbolo, diente inicial, diente final (D-078). Cada marca se guarda al momento y se puede deshacer. | Demo |
| RF-38 | Historial: ver el odontograma tal como estaba en una fecha anterior. | F2 |

### Evolución del tratamiento
| ID | Requisito | Fase |
|---|---|---|
| RF-39 | Por sesión: fecha, descripción, odontóloga (la de la sesión activa) y firma del paciente en el iPad. Fecha real, no futura y no mayor a un año. El texto sin firmar no se pierde (D-075). Al confirmar la firma, la cita de hoy pasa a atendida (D-070). | Demo |
| RF-40 | Una evolución firmada no se edita ni se borra; se corrige con una entrada nueva que cita la anterior. | Demo |
| RF-41 | Cada firma guarda fecha, hora, autora y hash de integridad. | F2 |

### Reportes
| ID | Requisito | Fase |
|---|---|---|
| RF-42 | Hoy (panel del día): paciente actual, citas de hoy con su estado y pacientes nuevos de la semana. | Demo |
| RF-43 | Pacientes: nuevos vs. recurrentes por mes, canal de llegada, inactivos ≥ 6 meses. | F2 |
| RF-44 | Clínico: hallazgos y tratamientos del odontograma por mes y odontóloga, y CPO/ceo promedio (D-026). | F3 |
| RF-45 | Facturación: facturado por mes, odontóloga y tratamiento; anuladas. Visible para las dos (D-032). | F3 |
| RF-46 | Filtros por fechas y odontóloga; exportación a Excel y PDF. Aplica a los reportes disponibles en cada fase (RF-43 en F2; RF-44 y RF-45 desde F3). | F2 |

### Facturación electrónica SRI (fase 3; detalles pendientes en Q-003)
| ID | Requisito | Fase |
|---|---|---|
| RF-47 | Factura electrónica: XML firmado con la .p12 de la clínica (XAdES-BES), recepción y autorización del SRI, RIDE en PDF. | F3 |
| RF-48 | Emisor configurable: persona natural, régimen general, nombre comercial Smile Dental Studio. | F3 |
| RF-49 | Tarifa de IVA por servicio (0% salud; estéticos según el contador). | F3 |
| RF-50 | Secuencial por establecimiento y punto de emisión, sin chocar con facturas ya emitidas. | F3 |
| RF-51 | La .p12 y su clave, cifradas en el servidor; nunca en el navegador. | F3 |
| RF-52 | Por confirmar: notas de crédito. | F3 |

### Datos y licencia
| ID | Requisito | Fase |
|---|---|---|
| RF-53 | Exportación completa de los datos de la clínica (fin de licencia). | F4 |
| RF-54 | Migración de las historias en Word como adjuntos PDF. | F4 |

## Requisitos no funcionales
| ID | Requisito |
|---|---|
| RNF-01 | Cada usuaria con su propia clave; sin cuentas compartidas (AM 5216, art. 15). |
| RNF-02 | RLS en todas las tablas: filtra por clínica y exige usuario activo. |
| RNF-03 | Auditoría inalterable de quién vio, creó o modificó cada historia. Hecho en la demo (D-064). |
| RNF-04 | Evoluciones, firmas y odontograma de solo inserción. |
| RNF-05 | HTTPS; datos y archivos cifrados en reposo; .p12 cifrada aparte. |
| RNF-06 | Respaldo diario (Supabase Pro) + copia mensual fuera de Supabase, antes de datos reales. |
| RNF-07 | Las historias no se eliminan; archivo pasivo a los 5 años sin atención. |
| RNF-08 | Política de privacidad, consentimiento y aviso de transferencia internacional. |
| RNF-09 | iPad horizontal primero; objetivos táctiles ≥ 44 px; acciones frecuentes en ≤ 3 toques. |
| RNF-10 | Responsive en PC y celular. |
| RNF-11 | Propuesto: agenda y ficha cargan en < 2 s con conexión móvil normal. |
| RNF-12 | Propuesto: si se corta internet, no se pierde lo escrito. |
| RNF-13 | Español de Ecuador, USD, dd/mm/aaaa, zona America/Guayaquil. |
| RNF-15 | Mantenible: principios SOLID, arquitectura hexagonal por funcionalidad con fronteras revisadas por ESLint, y reglas del negocio con pruebas (D-067, D-076). |
| RNF-16 | Aviso de "Sin conexión" en todas las pantallas; nada se da por guardado sin respuesta del servidor (D-075). |
| RNF-14 | Un solo código para todas las clínicas; la configuración de cada una va en la base. |

Ningún paciente real entra al sistema hasta cumplir RNF-01 a RNF-08.

## Modelo de datos preliminar (todas las tablas con `clinica_id` y RLS)
| Tabla | Qué guarda | Fase |
|---|---|---|
| `clinica` | Nombre comercial, logo, dirección, horario semanal, pausa de almuerzo, turno (30 min), datos del emisor | Demo |
| `usuario` | Nombre de usuario, nombre, activo, `es_propietaria`; enlazado a Supabase Auth con correo interno sintético | Demo |
| `paciente` | Datos de RF-05, número de historia, consentimientos (datos, WhatsApp) | Demo |
| `servicio` | Nombre, activo, visible en la landing (precio e IVA en F3) | Demo |
| `cita` | Paciente, servicio, inicio, fin, estado, origen (interna/online) | Demo |
| `historia_clinica` | Campos del Word (una por paciente) | Demo |
| `odontograma_registro` | Diente FDI, cara, símbolo, estado, autora, fecha (solo inserción) | Demo |
| `evolucion` | Fecha, descripción, odontóloga, firma, `corrige_a` (solo inserción) | Demo |
| `firma` | Tipo, imagen en Storage, fecha, hora, hash (solo inserción) | Demo |
| `recordatorio` | Cita, canal (API o wa.me), estado de envío, fecha | Demo |
| `adjunto` | Archivo en Storage y tipo | F2 |
| `auditoria` | Usuario, acción, tabla, registro, fecha; solo triggers (solo inserción) | F2 |
| `landing_contenido` | Textos, fotos, secciones y redes de la landing | F2 |
| `factura` | Secuencial, clave de acceso, estado SRI, XML, RIDE, totales e IVA | F3 |

## Criterios de aceptación de la demo
- [ ] Entra con su **usuario**; la suplente entra con el suyo y ve lo mismo. Las dos usuarias vienen precargadas (la gestión de usuarios es RF-03, F2); la salvaguarda de la propietaria se verifica con una prueba pgTAP.
- [ ] Registra un paciente nuevo y el sistema calcula la edad.
- [ ] Agenda una cita de 30 min y la alarga a 60 min; el sistema impide otra cita en esos turnos y no ofrece la pausa de 12:00 a 13:00.
- [ ] Ve la cita en el panel del día y la marca como atendida.
- [ ] Llena la historia clínica con los mismos campos y en el mismo orden del Word.
- [ ] El paciente firma la declaración con el dedo en el iPad.
- [ ] Marca una caries (rojo), una obturación (azul), una extracción indicada y una corona, cada una en ≤ 3 toques; la arcada superior aparece completa.
- [ ] Registra una evolución firmada; al intentar editarla solo puede agregar una corrección.
- [ ] Exporta la historia a PDF y se parece al Word.
- [ ] Si dio tiempo: su celular recibe un recordatorio de prueba desde el número de prueba de Meta.
- [ ] Todo funciona en iPad, PC y celular.
- [ ] Ve el aviso de antecedentes en la ficha de un paciente con alergias.
- [ ] Publicada en Cloudflare Workers + Supabase gratuito, con el aviso "Datos de prueba, no ingresar pacientes reales".
