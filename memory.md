# memory.md — Decisiones y contexto del proyecto Lunara

> Este archivo es la memoria permanente del proyecto. Claude Code lo carga en cada sesión (vía `CLAUDE.md`) y lo actualiza al terminar cada tarea.
> Reglas: solo información IMPORTANTE, cada entrada con fecha y fuente, nunca se borra historial (se marca `[REEMPLAZADA]` u `[OBSOLETA]`).
> Prefijos: **D-** decisión confirmada · **P-** propuesta sin confirmar (NO implementar) · **Q-** pregunta abierta · **L-** lección aprendida.

## Estado actual

- **Fase:** demo en construcción. Plan T0–T12 (ver el registro de sesiones). **T0 a T7 hechos** (cada migración la lleva Carlos a la nube con `db push` antes del `git push`). La demo está publicada en https://lunara.cespinozac05.workers.dev (D-054). Siguiente: T8 (evoluciones). Antes de T8 van los bloques de D-063 (hechos: 1, 2, 3 y 4; faltan 6, 5, 7 y 8). Falta llevar a la nube el bloque 4: `db push` de `20261101100000_usuarias.sql` y `npx supabase functions deploy usuarias`. La nube tiene las 6 migraciones hasta el bloque 3 (verificado con `supabase migration list --linked`, 2026-11-01).
- **Proyecto Supabase de la demo (en la nube):** ref `zbspbiqsdarfkiyvusnt`, región São Paulo, plan gratuito, a nombre de Carlos (D-039). Sus usuarias tienen contraseñas propias, distintas de las del seed, y solo Carlos las conoce.
- **Siguiente hito:** demo funcional con datos ficticios en ~1 semana (estimado, no fijo).
- **Documento de alcance:** "Lunara — Alcance y requisitos (v0.2)" en Claude Docs (2026-10-24), alineado con D-001 a D-037. Ante cualquier diferencia, manda este archivo.
- **Última actualización:** 2026-11-01.

## Contexto clave (no cambia)

- **Clínica piloto:** Smile Dental Studio, Santa Rosa, El Oro, Ecuador.
  - Dos odontólogas: la principal, dueña de la clínica, y una suplente que la cubre cuando falta. Nunca atienden a la vez. Ambas tienen los mismos permisos (D-032).
  - No tienen recepcionista ni asistente.
- **Situación actual:**
  - Las historias clínicas se llevan en un Word por paciente (`docs/referencia/HISTORIA_CLINICA.docx`).
  - Las citas llegan por WhatsApp, llamadas y a veces Instagram.
- **Formato de la historia clínica:** el Word es una versión recortada del Formulario 033 del MSP (Ecuador). Comparten la notación FDI, la simbología y los indicadores de placa, cálculo y gingivitis.
- **Competencia:**
  - OdontoZen (Ecuador): $19.99 a $79.99/mes. Tiene Formulario 033, SRI y firma con el dedo. Su WhatsApp es manual, "en un clic".
  - Dentalink (Chile): arma el mensaje en WhatsApp Web y alguien lo envía a mano.
- **Normativa aplicable:**
  - **AM 5216 del MSP:** clave personal por usuario, trazabilidad de accesos, copia certificada de la historia en 48 h, archivo pasivo a los 5 años sin atención.
  - **LOPDP:** los datos de salud son datos sensibles.
  - **SPDP 2025:** los establecimientos de salud que llevan historias clínicas deben designar un delegado de protección de datos. Es una obligación de la clínica.

## Decisiones confirmadas (D-)

| ID | Fecha | Decisión | Fuente |
|---|---|---|---|
| D-001 | 2026-10-12 | Construir un sistema de gestión odontológica (historias clínicas, odontograma, agenda, reservas online, recordatorios) para llevarlo a producción como producto comercial. | Carlos |
| D-002 | 2026-10-12 | La historia clínica se basa en el Formulario 033 del MSP. **Matizada por D-015 y D-016** (fidelidad al Word). | Carlos |
| D-003 | 2026-10-12 | ~~SaaS multiclínica~~ **[REEMPLAZADA por D-004]** | Carlos |
| D-004 | 2026-10-20 | Una instalación por clínica. Si el producto crece, se migra a SaaS. Todas las tablas llevan `clinica_id` desde el inicio. | Carlos |
| D-005 | 2026-10-20 | Datos, dominio y cuentas de hosting son de la clínica. El código es de Carlos; la clínica recibe una licencia de uso. | Carlos |
| D-006 | 2026-10-20 | Stack: Angular + Tailwind + TypeScript, con Supabase (PostgreSQL, Auth, Storage, Edge Functions). Sin backend propio en la demo. | Carlos |
| D-007 | 2026-10-20 | Hosting en Cloudflare Pages, plan gratuito, durante la adaptación. Supabase gratuito solo para la demo. Antes de datos reales: Supabase Pro (respaldos diarios). | Carlos |
| D-008 | 2026-10-20 | La demo usa solo datos ficticios. Plazo de ~1 semana, estimado y no fijo. | Carlos |
| D-009 | 2026-10-20 | **[REEMPLAZADA por D-032]** Roles: Administradora (principal, con acceso a facturación y configuración) y Odontóloga (suplente: ve y edita todas las historias). | Carlos |
| D-010 | 2026-10-20 | La facturación electrónica del SRI es obligatoria, en la fase 3. Emisor: persona natural, régimen general, nombre comercial Smile Dental Studio. | Clínica vía Carlos |
| D-011 | 2026-10-20 | Fuera de alcance por ahora: presupuestos y abonos, consentimientos clínicos por procedimiento, reporte de asistencia. La migración de las historias en Word va después de la fase de prueba. | Carlos |
| D-012 | 2026-10-20 | Reportes: panel del día, pacientes, clínico y facturación (este último cuando exista la facturación). | Carlos |
| D-013 | 2026-10-20 | El paciente firma con el dedo en el iPad la declaración de veracidad y protección de datos, y cada evolución del tratamiento. | Carlos |
| D-014 | 2026-10-20 | Nombre provisional del producto: "Lunara". Se usa el logo de Smile Dental. El nombre definitivo está pendiente (existe Lunara Health en el sector salud). | Carlos |
| D-015 | 2026-10-20 | La pantalla de la historia clínica es **fiel al Word**: mismos campos, mismo orden, mismas palabras. No se obliga a la odontóloga a adaptarse a algo nuevo. | Carlos |
| D-016 | 2026-10-20 | El **odontograma es fiel al Word**: misma disposición y simbología. No se agrega nada que ella no conozca. | Carlos |
| D-017 | 2026-10-20 | Inicio de sesión con **usuario y contraseña**, no con correo. Se implementa con un correo interno sintético en Supabase Auth; cualquiera de las usuarias restablece contraseñas (matizada por D-032). | Carlos |
| D-018 | 2026-10-20 | Sistema responsive: iPad, tablet, PC y celular. | Carlos |
| D-019 | 2026-10-20 | En la reserva online el paciente **no elige odontóloga**: lo atiende la que esté disponible. El paciente ve los horarios libres y reserva con sus datos. La reserva queda **agendada directamente**, sin confirmación. El paciente acepta la política de datos (LOPDP) al reservar. | Carlos |
| D-020 | 2026-10-24 | La parte pública es una **landing (SPA) que da a conocer la clínica e incluye la reserva online**, no una página exclusiva de reservas. Reemplaza a P-003. | Carlos |
| D-021 | 2026-10-24 | En la reserva online el paciente **elige el servicio de una lista desplegable**. No elige odontóloga. Reemplaza a P-004. | Carlos |
| D-022 | 2026-10-24 | Disponibilidad: la odontóloga principal trabaja casi todos los días; la suplente trabaja normalmente los fines de semana y cuando reemplaza a la principal. | Clínica vía Carlos |
| D-023 | 2026-10-24 | **No** se recogen antecedentes antes de la cita y **no** hay modo paciente por ahora. Se revisará según la retroalimentación de la odontóloga. Rechaza P-005. | Carlos |
| D-024 | 2026-10-24 | La reserva online no pide correo. El comprobante es la pantalla final con un botón "Agregar al calendario" (.ics). Confirma P-006. | Carlos |
| D-025 | 2026-10-24 | Recordatorio: **un solo mensaje** el día anterior, en horario de oficina, sin promociones: "Hola [nombre], te recordamos tu cita en [clínica] mañana a las [hora]. Si no puedes asistir, responde este mensaje." El canal (API o wa.me) está en D-029. | Carlos |
| D-026 | 2026-10-24 | **Sin CIE-10.** El CPO/ceo se calcula por dentro desde el odontograma y aparece **solo en el reporte clínico**, no en la historia ni en el PDF. El reporte clínico cuenta hallazgos y tratamientos del odontograma por mes y odontóloga. Los "planes" del 033 no se incluyen. Confirma P-008. | Carlos delegó la decisión en Claude |
| D-027 | 2026-10-24 | La landing es un **complemento** del sistema principal y va **después de la demo** (fase 2). Su contenido (textos, fotos, servicios) se edita desde el panel. Técnica: prerender para SEO, Cloudflare Turnstile y límite por IP contra reservas falsas, sin testimonios inventados. Las fotos y los textos se definen después. Confirma P-013. | Carlos + decisión técnica |
| D-028 | 2026-10-24 | **No se calculan duraciones por servicio.** Los tratamientos varían; lo importante es que la reserva se haga y que el paciente recuerde su cita. El servicio elegido en la reserva es informativo. Rechaza P-016. | Carlos |
| D-029 | 2026-10-24 | Recordatorios por la **API oficial de WhatsApp**. En la demo, con el número de prueba gratuito de Meta. En producción, con coexistencia, una vez que la clínica pase su número de WhatsApp normal a **WhatsApp Business** (Carlos se lo recomendará). Mientras no migre, se usa wa.me como respaldo. Confirma P-014. | Carlos |
| D-030 | 2026-10-24 | La reserva online solo ofrece horas **dentro del horario de atención semanal** de la clínica, en **turnos de 30 min**. | Carlos |
| D-031 | 2026-10-24 | **No hay asignación automática por día**: la principal a veces trabaja fines de semana. | Carlos |
| D-032 | 2026-10-24 | **Un solo nivel de permisos:** la suplente tiene los mismos permisos que la principal, incluida la facturación. Cada una tiene **su propio usuario** (AM 5216: clave personal; cada evolución registra quién atendió). Salvaguarda técnica: **nadie puede desactivar la cuenta de la propietaria, ni ella misma**, para evitar que la clínica se quede sin acceso. Reemplaza los roles diferenciados de D-009. | Carlos |
| D-033 | 2026-10-24 | **Agenda única de la clínica:** nunca atienden las dos a la vez (una sola área de atención). **1 paciente por turno** de 30 min; las reservas no se asignan a ninguna odontóloga; el choque de horarios se valida a nivel de clínica. La odontóloga que atendió queda registrada al llenar la evolución. Reemplaza la asignación propuesta en P-015 y P-017. | Carlos |
| D-034 | 2026-10-24 | Horario de atención: **lunes a sábado, de 9:00 a 17:30**, con **pausa de almuerzo de 12:00 a 13:00** sin citas. Son valores aproximados: el horario y la pausa son **configurables** desde el panel, no van fijos en el código. El sábado tiene el mismo horario (Carlos cree que solo se atiende el sábado del fin de semana). | Clínica vía Carlos |
| D-035 | 2026-10-24 | Servicios iniciales de la lista (agenda, reserva online y landing): Ortodoncia preventiva · Restauraciones dentales · Blanqueamiento dental · Extracciones simples y de muelas del juicio · Prótesis dental · Endodoncia · Diseño de sonrisa · Ortodoncia convencional y especializada. La lista se edita desde el panel. | Clínica vía Carlos |
| D-036 | 2026-10-24 | Los **días cerrados se omiten por ahora**. Pospone P-018. | Carlos |
| D-037 | 2026-10-24 | Odontograma de la demo: **arcada superior completa** (el Word recorta el 20% superior de su imagen y no se ven los dientes 18 a 28), rótulo **82** corregido (el Word dice "83" dos veces), **sin filas de movilidad ni recesión**, y caries u obturaciones marcadas **sobre la cara** del diente. No hay foto de una historia real: **la demo es la validación** y se corrige con la retroalimentación de la odontóloga. | Propuesta de Claude aceptada por Carlos al cerrar la planificación |
| D-038 | 2026-10-24 | Dependencias de la demo aprobadas: Angular (+ service worker), supabase-js, Tailwind (+ PostCSS), angular-eslint, Vitest + jsdom, Playwright, CLI de Supabase, `signature_pad` (firma) y `pdfmake` (PDF, carga diferida). Cierra Q-012. | Carlos |
| D-039 | 2026-10-24 | Repositorio: `github.com/Carl0u/Lunara`. Por el momento, las cuentas de Supabase y Cloudflare de la demo están a nombre de Carlos (D-005 sigue siendo la meta). Logo de la clínica: `img/logo.jpg`. Cierran Q-016 y la parte git de Q-011. | Carlos |
| D-040 | 2026-10-24 | **Sesión persistente:** la sesión sigue abierta al cerrar la app. Confirma esa parte de P-011; el bloqueo por inactividad sigue pendiente. Cierra Q-013. | Carlos |
| D-041 | 2026-10-24 | El N° de historia es un **número correlativo automático** por clínica. Cierra Q-014. | Carlos |
| D-042 | 2026-10-24 | La cédula se valida con su **dígito verificador** (confirma P-001: aviso que deja guardar, más pasaporte y "sin documento"). | Carlos ("validar correctamente la cédula") |
| D-043 | 2026-10-24 | **Sin aviso de antecedentes** en la ficha. Rechaza P-009. | Carlos |
| D-044 | 2026-10-24 | "Alegias" del Word se muestra como **"Alergias"**. Confirma P-012. | Carlos |
| D-045 | 2026-10-24 | La agenda interna **no permite citas fuera del horario configurado** ni en la pausa de almuerzo. Cierra Q-017. | Carlos |
| D-046 | 2026-10-24 | Odontograma (cierra Q-015): **(a)** Endodoncia, corona y prótesis fija, removible y total: rojo = indicada, azul = realizada o existente (RF-35). La pérdida por otra causa tiene un solo estado, en el color de la leyenda. **(b)** Prótesis fija y removible: diente inicial → símbolo → diente final, dentro de la misma fila. La prótesis total se marca por arcada (un diente de la arcada → símbolo). **(c)** Caries y obturado se marcan por cara; se pueden elegir varias caras antes del símbolo (por ejemplo, MOD). **(d)** Las marcas de diente completo pueden coexistir (endodoncia + corona) y cada una pasa de rojo a azul con un registro nuevo. Las marcas de ausencia (X roja, X azul y círculo con X) se reemplazan entre sí. **(e)** Números de diente en un solo color neutro. **(f)** En celular, solo el odontograma se desplaza horizontalmente; la página no. | Carlos delegó la decisión en Claude (criterio de odontólogo con trayectoria) |
| D-047 | 2026-10-24 | Contraseña de cada usuaria: **mínimo 8 caracteres, con mayúsculas, minúsculas, al menos un número y al menos un carácter especial**. Se configura en Supabase Auth: `minimum_password_length = 8` y `password_requirements = "lower_upper_letters_digits_symbols"`. También hay que aplicarlo en el proyecto en la nube (T3). Supabase solo reconoce como especiales los símbolos del teclado inglés: la ñ, ¿ y ¡ no cuentan, y conviene decirlo en la pantalla de contraseñas (F2). | Carlos (el número lo aceptó al cerrar Q-020) |
| D-048 | 2026-10-24 | Presupuesto del bundle inicial: aviso a los 700 kB y error a 1 MB (antes 500 kB y 1 MB). supabase-js va en el bundle inicial porque la sesión se recupera al arrancar (D-040); cada pantalla y `pdfmake` se cargan aparte, cuando se usan. | Carlos delegó la decisión en Claude |
| D-049 | 2026-10-24 | El repo `Carl0u/Lunara` queda **público**, como portafolio de Carlos, **con los datos de la clínica completos**. Cierra Q-019. | Carlos |
| D-050 | 2026-10-24 | **Un solo proyecto en la nube** (`lunara-demo`), sin un segundo proyecto de desarrollo. El desarrollo y las pruebas (pgTAP y e2e) siguen en Supabase local con Docker; la nube se revisa con `npm run start:nube` y desde supabase.com. | Carlos |
| D-051 | 2026-10-24 | **Ningún dato sensible en el repo:** llaves secretas y service_role, contraseñas de la base y de las usuarias de la nube, tokens (WhatsApp) y la firma `.p12` van en `.env.local` o en los secretos de Supabase, que están en `.gitignore`. Lo que sí se versiona, porque es público por diseño: la URL y la llave publicable del proyecto, y las contraseñas del seed, que solo sirven en Supabase local. | Carlos |
| D-052 | 2026-10-24 | Si se cambian los antecedentes después de que el paciente firmó la declaración, se pide una **firma nueva** (confirma P-020; se implementa en T7). | Carlos |
| D-053 | 2026-10-24 | El campo "Usuario" acepta el nombre (`suplente`) o el correo interno completo (`suplente@usuarios.lunara.invalid`). Una usuaria sin confirmar ve "Esta usuaria todavía no está confirmada." en lugar del mensaje de conexión. | Carlos |
| D-054 | 2026-10-24 | La demo se publica en **Cloudflare Workers** (solo archivos estáticos), no en Pages: es lo que creó el panel de Cloudflare. URL: https://lunara.cespinozac05.workers.dev. Se despliega sola con cada push a `main`: Cloudflare corre `npm run build` y luego `npx wrangler deploy` con `wrangler.jsonc`. Matiza D-007 (sigue siendo plan gratuito de Cloudflare). | Carlos creó el proyecto; verificado al desplegar |
| D-055 | 2026-10-24 | **Cierre de sesión tras 4 horas sin actividad** (toques o teclas), también si la app estuvo cerrada: al abrirla se revisa la hora de la última actividad, que es lo único que se guarda en el navegador. Completa P-011 junto con D-040. Se recomienda además el código de bloqueo del iPad. | Carlos (propuso las 4 h) |
| D-056 | 2026-10-24 | Configuración de la clínica (T4, plan aprobado):
- Pantalla "Configuración" con datos de la clínica, encabezado de la historia (2 líneas + logo), horario semanal y servicios.
- El horario va en la tabla `horario_atencion`, con una fila por día que se atiende. Las horas se eligen en pasos de 30 min, de 06:00 a 22:00, y hay una sola pausa para todos los días.
- Logo: PNG, JPG o WebP de hasta 2 MB, en el bucket privado `clinica/<clinica_id>/logo`, con URL firmada de 10 min.
- Los servicios se agregan, se renombran y se desactivan; no se borran ni se reordenan (los nuevos van al final). | Carlos aprobó el plan de T4 |
| D-057 | 2026-10-24 | Pacientes (T5):
- **Nombres** y **apellidos** van en dos campos; en la historia y en el PDF se muestran juntos, como en el Word.
- **Obligatorios:** nombres, apellidos, documento (o "sin documento"), fecha de nacimiento y celular. **Opcionales:** profesión, correo y canal de llegada.
- **Sin duplicados:** un documento repetido dentro de la clínica no se guarda y la pantalla muestra quién lo tiene.
- **Celular:** 10 dígitos que empiezan con 09.
- **Edad:** en años; a los menores de 1 año, en meses.
- **Desactivar:** existe la columna `activo`, pero sin botón por ahora.
- El N° de historia lo asigna la base con un contador por clínica (`clinica.ultimo_numero_historia`). Se guarda quién registró y quién editó al paciente. | Carlos aprobó cada decisión |
| D-058 | 2026-10-25 | Odontograma (T6). Carlos pidió que fuera lo más intuitivo posible y que se tomaran ejemplos de otros programas:
- **Panel del diente** con dos formas de elegir las caras: tocándolas en el dibujo grande o con botones V·M·O·D·L/P (como Open Dental). Las caras elegidas se ven escritas ("Caras: M · O · D", como Dentalink).
- **Paleta en dos columnas** igual a la leyenda del Word: rojo (por hacer) y azul (realizado). Cada botón trae su color, así que una caries es diente → cara → símbolo (3 toques) y una corona es diente → símbolo (2).
- **Anular, no borrar** (como Dentalink): cada marca del diente tiene "Anular" y queda en el historial con fecha y odontóloga. Tras cada marca o anulación aparece un aviso con "Deshacer". El panel sigue abierto para seguir marcando.
- **Ajustes de dibujo:** todos los dientes del mismo tamaño (en la imagen del Word, 27-28, 37-38, 65 y 75 se ven estirados), temporales alineados bajo sus permanentes y prótesis dibujadas en una franja del lado de la oclusión.
- **Ubicación:** va en la pestaña "Historia clínica" de la ficha; T7 agrega el resto de la historia alrededor.
- Fuentes: [ayuda de Dentalink](https://intercom.help/softwaredentalink/es/articles/9493218-como-usar-el-odontograma) y [manual de Open Dental](https://opendental.com/manual/entertreatment.html). | Carlos aprobó el plan y delegó el criterio clínico (D-046) |
| D-059 | 2026-10-25 | Tras la crítica de diseño (`/impeccable critique`, 26/40), el panel del diente pasa a estar **acoplado junto al odontograma** en iPad horizontal, sin velo: tocar otro diente cambia el panel. Se mantiene el orden diente → cara → símbolo (no se adopta la "paleta fija primero"). Alcance inmediato: solo los 3 problemas P1 (panel acoplado, accesibilidad del odontograma y desbordamiento en iPad vertical); formularios y orden de la ficha quedan para después de T7. | Carlos |
| D-060 | 2026-10-25 | Pasada de interfaz (`/impeccable delight`, `layout` y `animate`): se mantiene la **fuente del sistema** (sin dependencia nueva). El **Panel del día** es, hasta T9, una bienvenida simple: saludo según la hora de Ecuador con el nombre de la usuaria, la fecha de hoy y accesos a "Buscar paciente" y "Nuevo paciente", **sin datos inventados**. Movimiento suave y corto (160-520 ms), siempre con alternativa para "reducir movimiento". | Carlos aprobó el plan |
| D-061 | 2026-10-25 | En la hoja del diente (celular e iPad vertical), el **diente grande muestra todas las marcas** como el odontograma: caras, símbolos de diente completo y el tramo de prótesis que lo cruza, con la misma animación. En celular la cabecera ("Diente N" + "Listo") queda fija con un diente pequeño de 44 px, porque la paleta obliga a desplazarse. Se quitan las transiciones entre páginas (`withViewTransitions`) por L-019. | Carlos delegó la decisión en Claude ("solo si es mejor experiencia") |
| D-062 | 2026-10-25 | Historia clínica (T7, plan aprobado):
- La pestaña "Historia clínica" sigue el orden del Word: encabezado con lugar y fecha de apertura y los datos del paciente (de su ficha), motivo, enfermedad actual, signos vitales, antecedentes, declaración y firma, examen estomatognático, odontograma e indicadores. Arriba, accesos a cada sección.
- **Se guarda con un botón**, en una barra que aparece solo con cambios, y avisa al salir con cambios sin guardar. El odontograma sigue guardando cada marca al momento.
- **Antecedentes en tres estados:** sin responder, Sí y No. "Especifique" aparece y se guarda solo con Sí.
- **La firma no bloquea guardar.** Firmar guarda antes la historia; la base copia los antecedentes guardados en la firma (la pantalla no puede mandarlos), y si cambian, la historia pide firmar de nuevo (D-052). Las firmas viejas quedan en la base.
- Firma en hoja a pantalla completa con `signature_pad`, PNG en el bucket privado `firma` (sin sobrescribir ni borrar). | Carlos aprobó el plan y las 4 decisiones |
| D-063 | 2026-10-25 | Plan tras la auditoría técnica (16/20), en 8 bloques: 1 robustez · 2 CI · 3 registro de auditoría (cambios por triggers y aperturas de ficha; lo ven las dos usuarias; nadie lo borra) · 4 usuarias desde Configuración con Edge Function (crear, restablecer contraseña con cambio obligatorio al entrar, desactivar salvo la propietaria, cambiar sus propios datos) · 6 firma revisable (grande, siempre visible, con historial) · 5 adaptar · 7 pulido UX/UI · 8 animaciones sutiles (sin View Transitions). Bloque 1 hecho: la historia no se sobrescribe entre dispositivos (versión por `actualizado_en`, aviso y "Recargar"), errores con un modelo común (`core/app-error.ts`), firma que se reintenta sin dejar imágenes sueltas y diálogo compartido (`shared/dialog/dialog-focus.ts`). | Carlos aprobó el plan y las decisiones recomendadas |
| D-064 | 2026-10-26 | Registro de auditoría (bloque 3 de D-063): tabla `auditoria` de solo inserción (sin UPDATE, DELETE ni TRUNCATE para nadie). Triggers registran crear y editar de paciente e historia, firmas, y marcas y anulaciones del odontograma. Al **editar** se guarda cada campo cambiado **con su valor anterior y el nuevo** (sin la autoría, que cambia sola), para poder reconstruir la historia; la pantalla solo muestra qué campos cambiaron. La **apertura de una ficha** se registra una vez cada 10 minutos por usuaria y paciente. Lo hecho desde el panel de Supabase queda sin usuaria ("Panel de Supabase"). Pantalla: Configuración → "Registro de actividad", por día, buscable por paciente. | Carlos aprobó el bloque (D-063); los detalles los decidió Claude |
| D-065 | 2026-11-01 | Usuarias (bloque 4 de D-063): desde la app nadie escribe en `usuario`; todo pasa por la Edge Function `usuarias` (service_role solo en el servidor), que llama a funciones SQL que solo ejecuta service_role y que dejan el rastro en la auditoría con quien lo hizo. Configuración → Usuarias: crear con **contraseña temporal generada** (fácil de dictar, se muestra una vez), restablecer, desactivar y reactivar. **Nadie se desactiva a sí misma ni a la propietaria.** Con contraseña temporal (`debe_cambiar_contrasena`) la base no muestra ningún dato hasta elegir una propia, que no puede ser la temporal. Mi cuenta (tocando el nombre en el encabezado): cambiar el nombre visible y la contraseña (pide la actual). El nombre de usuario no cambia. Cambiar o restablecer una contraseña **cierra todas las sesiones** de esa usuaria (lo hace Auth, L-023). | Carlos aprobó el plan y las 6 decisiones |

## Propuestas sin confirmar (P-) — NO implementar todavía

| ID | Fecha | Propuesta | Motivo | Estado |
|---|---|---|---|---|
| P-001 | 2026-10-20 | Validación de la cédula con dígito verificador | — | **[CONFIRMADA como D-042]** |
| P-002 | 2026-10-20 | Bloqueos de horario por odontóloga | — | **[OBSOLETA: agenda única (D-033) y días cerrados pospuestos (D-036)]** |
| P-003 | 2026-10-20 | ~~Página pública solo de reservas~~ | — | **[RECHAZADA, ver D-020]** |
| P-004 | 2026-10-20 | ~~Motivos simples en vez de servicios~~ | — | **[REEMPLAZADA por D-021]** |
| P-005 | 2026-10-20 | ~~Modo paciente en el iPad~~ | — | **[RECHAZADA por ahora, ver D-023]** |
| P-006 | 2026-10-20 | Sin correo en la reserva, comprobante en pantalla | — | **[CONFIRMADA como D-024]** |
| P-007 | 2026-10-20 | Mensaje único de recordatorio | — | **[CONFIRMADA como D-025; el canal pasa a P-014]** |
| P-008 | 2026-10-24 | Sin CIE-10, CPO/ceo solo en el reporte | — | **[CONFIRMADA como D-026]** |
| P-009 | 2026-10-20 | ~~Aviso visible de antecedentes en la ficha~~ | — | **[RECHAZADA, ver D-043]** |
| P-010 | 2026-10-20 | Ajustes del odontograma | — | **[PASA A D-037]** |
| P-011 | 2026-10-20 | Sesión persistente en el iPad, con bloqueo por inactividad. | Es lo que realmente agiliza el acceso (D-017). | **[CONFIRMADA: D-040 (sesión persistente) y D-055 (cierre tras 4 h sin actividad)]** |
| P-012 | 2026-10-24 | "Alegias" → "Alergias" | — | **[CONFIRMADA como D-044]** |
| P-013 | 2026-10-24 | Landing en la fase 2, editable, con prerender y antispam | — | **[CONFIRMADA como D-027]** |
| P-014 | 2026-10-24 | API de WhatsApp con número de prueba y coexistencia | — | **[CONFIRMADA como D-029]** |
| P-015 | 2026-10-24 | Horario semanal por odontóloga (principal entre semana, suplente fines de semana) + bloqueos por excepciones. Asignación automática de las reservas online según quién atiende ese día. Absorbe P-002. | — | **[REEMPLAZADA por P-017]** |
| P-016 | 2026-10-24 | Cada servicio de la lista online tiene su duración. Los que requieren evaluación previa (por definir con la clínica) se reservan como "valoración". | La duración depende del tratamiento. | **[RECHAZADA, ver D-028]** |
| P-017 | 2026-10-24 | Configuración mínima de horarios | — | **[RESUELTA: D-030 y D-031; el resto pasa a P-018]** |
| P-018 | 2026-10-24 | Días cerrados | — | **[POSPUESTA, ver D-036]** |
| P-019 | 2026-10-24 | ~~Servicio "Valoración / primera consulta"~~ | — | **[RECHAZADA por Carlos]** |
| P-020 | 2026-10-24 | Nueva firma si cambian los antecedentes | — | **[CONFIRMADA como D-052]** |
| P-021 | 2026-10-24 | Cuando haya una versión nueva publicada, mostrar un aviso "Hay una versión nueva" con un botón **Actualizar**, en lugar de esperar a que la odontóloga recargue dos veces. | El service worker de la PWA usa la versión anterior hasta la siguiente carga (verificado en la demo publicada). | Esperando a Carlos |

## Preguntas abiertas (Q-)

- ~~**Q-001** Foto de una historia llenada~~ **[CERRADA 2026-10-24: no está disponible; ver D-037]**
- ~~**Q-002** ¿La suplente ve la facturación?~~ **[CERRADA 2026-10-24: sí, ver D-032]**
- **Q-003** Facturación (fase 3), a confirmar con el contador:
  - Sistema y secuenciales actuales.
  - Obligación de llevar contabilidad.
  - IVA de los procedimientos estéticos (servicios de salud 0%; estéticos según el SRI).
  - Si la suplente factura con el RUC de la clínica.
  - Notas de crédito.
- ~~**Q-004** Servicios y horario~~ **[CERRADA 2026-10-24: ver D-034 y D-035]**
- **Q-005** Nombre comercial definitivo del producto. Hay que buscarlo en SENADI, clases 9 y 42.
- ~~**Q-006** ¿Landing en el alcance?~~ **[CERRADA 2026-10-24: sí, ver D-020]**
- **Q-007** Plazo legal de conservación de las historias (15 años según una fuente no oficial) y validez de la firma capturada en pantalla.
- ~~**Q-008** ¿WhatsApp Business?~~ **[CERRADA 2026-10-24: usa WhatsApp normal; ver P-014]**
- **Q-009** Contenido de la landing (fotos, textos, redes): se define después; no bloquea la demo.
- ~~**Q-010** Horario exacto~~ **[CERRADA 2026-10-24: ver D-034; valores aproximados y configurables]**
- ~~**Q-011** Git y Docker~~ **[CERRADA 2026-10-24: git en D-039; Carlos instaló Docker Desktop en `D:\Docker\Programa`, con los datos en `D:\Docker\data`. Verificado con `docker run hello-world`]**
- ~~**Q-012** Dependencias~~ **[CERRADA: D-038]**
- ~~**Q-013** Sesión~~ **[CERRADA: D-040]**
- ~~**Q-014** N° de historia~~ **[CERRADA: D-041]**
- ~~**Q-015** Odontograma~~ **[CERRADA: D-046]**
- ~~**Q-016** Cuentas y logo~~ **[CERRADA: D-039]**
- ~~**Q-017** Citas fuera de horario~~ **[CERRADA: D-045]**
- **Q-018** Recordatorio (solo si da tiempo): hora exacta de envío "en horario de oficina" y cuenta de Meta for Developers con el celular de Carlos como destinatario de prueba.
- ~~**Q-019** ¿Repo público?~~ **[CERRADA 2026-10-24: sí, con los datos de la clínica; ver D-049]**
- ~~**Q-020** ¿La contraseña también exige un número?~~ **[CERRADA 2026-10-24: sí, `lower_upper_letters_digits_symbols`; ver D-047]**

## Lecciones aprendidas (L-)

> Formato: `L-NNN · AAAA-MM-DD · Contexto → Regla`. Se agregan cuando Carlos corrige algo, cuando falla una verificación evitable o cuando se descubre algo no obvio.

- L-001 · 2026-10-20 · Propuse campos del 033 que el Word no tiene y Carlos pidió fidelidad al Word → Antes de agregar cualquier campo o elemento a la historia clínica o al odontograma, verificar que exista en `docs/referencia/`. Si no existe, va como P-, no se implementa.
- L-002 · 2026-10-20 · El Word recorta su imagen del odontograma → Ver las imágenes originales de `docs/referencia/` y no asumir que lo impreso muestra todo.
- L-003 · 2026-10-24 · Al revisar el entorno para la demo, la PC de Carlos no tenía Docker (verificado con `docker --version`) → Antes de una tarea que toque la base, comprobar `docker --version`. Sin Docker no corren `npx supabase start` ni `npx supabase test db`: decirlo y no reportar las pruebas pgTAP como hechas.
- L-004 · 2026-10-24 · El repo que dio Carlos resultó público → Antes del primer push a un remoto, comprobar su visibilidad (`curl -s https://api.github.com/repos/<dueño>/<repo>`). No subir nada a un repo público sin el OK explícito de Carlos.
- L-005 · 2026-10-24 · Al crear el proyecto con Angular 22.2 y TypeScript 6.0 (verificado en los tipos de `@angular/core` y con `tsc`) → OnPush ya es el valor por defecto de los componentes y `strict` ya es el valor por defecto de TypeScript: no hace falta declararlos. npm 11 bloquea los scripts de instalación (`npm install-scripts ls`); los 4 bloqueados (esbuild, lmdb, msgpackr-extract, @parcel/watcher) no hacen falta para build, test ni e2e, y la CLI de Supabase funciona sin ellos. Si una dependencia nueva falla tras instalarla, revisar primero `npm install-scripts ls`.
- L-006 · 2026-10-24 · El ingreso devolvió "Email logins are disabled" (verificado con la API de Auth local) → En `supabase/config.toml`, `[auth.email] enable_signup = false` apaga también el ingreso con contraseña. El registro público se cierra solo con `[auth] enable_signup = false`. Lo mismo aplica al proyecto en la nube (T3): revisar las dos opciones.
- L-007 · 2026-10-24 · Con 6 navegadores en paralelo, las pruebas de iPad (WebKit en Windows) pasaron de 30 s → `playwright.config.ts` usa `workers: 3`. Si vuelven a fallar por tiempo, correr primero `npx playwright test --project=ipad-horizontal` para separar la lentitud de un error real, antes de tocar los tiempos de espera.
- L-008 · 2026-10-24 · `ng serve --configuration production` activó el service worker de la PWA en localhost:4400: tras recompilar sirvió archivos viejos y la página quedó en blanco (504) → Para servir en desarrollo contra la nube, usar la configuración `nube` (desarrollo + environment de producción, sin service worker). Si la página queda en blanco con 504, desregistrar el service worker del navegador y borrar sus cachés.
- L-009 · 2026-10-24 · El primer despliegue en Cloudflare Workers respondía 404 en todas las rutas → Un Worker de archivos estáticos necesita `wrangler.jsonc` con `assets.directory = ./dist/lunara/browser` y `not_found_handling = "single-page-application"`. Antes de subir un cambio de despliegue, validarlo con `npx wrangler deploy --dry-run`.
- L-010 · 2026-10-24 · `supabase gen types` marca como obligatorios y no nulos todos los argumentos de una función SQL; pasar `null` no compila → A un argumento opcional de una función SQL darle `default null` y no enviarlo desde TypeScript.
- L-011 · 2026-10-24 · Las capturas por elemento (`locator.screenshot`) dentro de `<main>` con scroll propio recortan la barra de navegación y engañaron con un texto "cortado" que no lo estaba → Para revisar la navegación o el diseño general, usar capturas de la ventana completa; las de elemento sirven solo para el contenido de esa sección. Además, revisar a ojo las capturas de celular: las pruebas no detectan controles angostos que cortan su texto.
- L-012 · 2026-10-24 · Un `getByText(/^N° \d+$/)` no encontró el badge porque el marcado deja espacios alrededor del texto → En las e2e, para textos que vienen de la plantilla, usar `data-testid` con `toHaveText(/…/)` o una regex sin `^` ni `$`.
- L-014 · 2026-10-24 · Tras un despliegue, la demo publicada siguió mostrando la versión anterior: la servía el service worker de la PWA → Al revisar un despliegue, recargar una vez antes de concluir que algo falta (o comprobar el código nuevo en los archivos de `ngsw.json`).
- L-015 · 2026-10-25 · Figuras SVG dentro de un `ng-template` (fuera de un `<svg>`) se crean como HTML y no se dibujan → Escribirlas como `<svg:path>`, `<svg:circle>`, `<svg:rect>`. Y si una pantalla limita el ancho (`max-w-3xl`), revisar que el odontograma conserve dientes de 44 px o más en el iPad.
- L-016 · 2026-10-25 · La variable de un `ng-template` (`let-opcion`) no tiene tipo y el build estricto falló al indexar `texts.symbols[opcion.simbolo]` → En plantillas reutilizables, pasar los textos ya calculados en el objeto (por ejemplo, `opcion.nombre`) en vez de indexar dentro de la plantilla. Y las e2e no deben depender de que la base local esté vacía (la lista muestra 50): buscar el registro en vez de esperarlo en la lista inicial.
- L-017 · 2026-10-25 · Un `prettier --write "src/app/**"` reformateó 30 archivos que no se tocaban, incluido el generado `database.types.ts` → Pasar Prettier solo a los archivos editados en la tarea y revisar `git diff --stat` antes de verificar. Y al editar texto con `String.replace` en Node, usar índices o una función: un `$` en el texto de reemplazo se interpreta como patrón.
- L-018 · 2026-10-25 · **Se repitió L-012:** una e2e con `getByText(/^Paciente registrado · N° d+$/)` falló aunque el texto estaba (el aviso lleva un ícono y espacios) → En las e2e nunca anclar con `^` o `$` un texto de la plantilla; usar `getByRole(...).filter({ hasText: /…/ })` o `data-testid`. Por repetirse, se propone subirla a `.claude/rules/verificacion.md`.
- L-019 · 2026-10-25 · Con `withViewTransitions` del router, Configuración en iPad (WebKit) quedó en "Cargando…" en 4 de 12 repeticiones; sin la transición pasó 12 de 12 → No usar View Transitions mientras el iPad (Safari/WebKit) sea el dispositivo principal. Si una e2e de WebKit falla dos veces en corridas completas, repetirla con `--repeat-each=6 --project=ipad-horizontal` antes de llamarla intermitente.
- L-020 · 2026-10-25 · `npm run db:types` vacía `database.types.ts` un momento al regenerarlo y `ng serve` quedó con errores viejos aunque el build pasaba → Después de `db:types`, si el navegador muestra la versión anterior, revisar `preview_logs` y reiniciar el servidor de desarrollo antes de buscar el error en el código.
- L-021 · 2026-10-25 · Con el servidor de desarrollo del panel abierto, `npm run verify` tardó 5 min y dos e2e de iPad pasaron de 30 s; solo en iPad y sin ese servidor pasaron todas → Antes de `verify`, detener el servidor del panel (`preview_stop`). Una e2e con dos páginas abiertas lleva `test.slow()`, y las revisiones de muchos controles se miden en un solo `page.evaluate`.
- L-022 · 2026-10-26 · El lockfile hecho en Windows no tenía las dependencias empaquetadas de `@tailwindcss/oxide-wasm32-wasi`, que suelen romper `npm ci` en Linux (CI) → Antes de tocar la CI o agregar dependencias, correr `npm install --package-lock-only --ignore-scripts` y versionar el lockfile si cambia (solo agrega entradas, no cambia versiones).
- L-023 · 2026-11-01 · Al cambiar una contraseña con `auth.admin.updateUserById`, Auth cerró todas las sesiones de esa usuaria y su token dejó de servir para `getUser` (verificado con curl en Supabase local) → Después de cambiar la propia contraseña, la app vuelve a entrar con la nueva (`AuthService.signInAgain`). No contar con que la sesión sigue viva tras un cambio de contraseña.
- L-024 · 2026-11-01 · `deno check` desde `supabase/functions` no encontró `@supabase/supabase-js`: Deno busca `deno.json` desde la carpeta en que se corre, no desde la del archivo → Correr `deno check` y `deno lint` dentro de la carpeta de cada función (en la CI, `working-directory`). Sin Deno instalado, se prueba con `docker run denoland/deno:2.5.6`.
- L-013 · 2026-10-24 · `supabase gen types` marca como obligatoria en el insert una columna NOT NULL sin default aunque la llene un trigger (`numero_historia`) → Darle un `default` a esas columnas para no forzar tipos en TypeScript.

## Registro de sesiones

- **2026-10-12:** Investigación de competencia y normativa. Decisiones D-001 a D-003.
- **2026-10-20:**
  - Cambio a una instalación por clínica, stack Angular + Supabase, Cloudflare.
  - Documento de alcance v0.1.
  - Carlos revisó los requisitos y salieron D-015 a D-019 y P-001 a P-011.
- **2026-10-24:** Se crean `CLAUDE.md`, `memory.md` y `.claude/rules/`.
- **2026-10-24:** Carlos confirma D-020 a D-025: landing con reserva, lista de servicios, disponibilidad de las odontólogas, sin antecedentes previos, sin correo, mensaje único. Quedan P-008, P-013 a P-016 y Q-008 y Q-009.
- **2026-10-24:** D-026 (CIE-10 fuera, CPO/ceo solo en el reporte), D-027 (landing como complemento editable, fase 2), D-028 (sin duraciones por servicio). La clínica usa WhatsApp normal. Abiertas: P-014 y P-017.
- **2026-10-24:** D-029 (WhatsApp API + recomendar WhatsApp Business), D-030 (horario semanal y turnos de 30 min), D-031 (sin asignación automática). Abierta: P-018. Documento de alcance actualizado a la v0.2.
- **2026-10-24:** D-032 (mismos permisos para las dos, usuario propio cada una) y D-033 (agenda única, 1 paciente por turno, sin asignación).
- **2026-10-24:** D-034 (horario de lunes a viernes, configurable), D-035 (8 servicios), D-036 (días cerrados pospuestos). Abiertas: P-019 y Q-010.
- **2026-10-24:** D-034 actualizado: lunes a sábado de 9:00 a 17:30, almuerzo de 12:00 a 13:00. P-019 rechazada. Planificación cerrada para iniciar la demo.
- **2026-10-24:** Plan de la demo propuesto, esperando aprobación: T0 preparación · T1 esqueleto · T2 base y acceso · T3 primer despliegue · T4 configuración y servicios · T5 pacientes · T6 odontograma · T7 historia y firma · T8 evoluciones · T9 agenda y panel del día · T10 PDF · T11 WhatsApp (solo si da tiempo) · T12 aceptación. Nuevas: P-020, Q-011 a Q-018, L-003.
- **2026-10-24:** Carlos responde las preguntas: D-038 a D-046 (P-001 y P-012 confirmadas, P-009 rechazada, sesión persistente, N° correlativo, sin citas fuera de horario; odontograma delegado en Claude). T0: `git init` y remoto configurado; el repo es público (Q-019), sin push. T1: Angular 22.2.4 zoneless + Tailwind 4 + Vitest + angular-eslint + Playwright (iPad, PC y celular) + PWA solo de la app + `supabase init`. Íconos de la PWA recortados del logo (D-014).
- **2026-10-24:** Push a GitHub hecho por Carlos (el repo sigue público; Q-019 abierta). Docker Desktop reinstalado en D:. T2:
  - Migración con `clinica`, `usuario` y `servicio`, RLS, `app.clinica_actual()` (null si la usuaria está desactivada) y un trigger que impide desactivar a la propietaria o borrar usuarias.
  - Seed ficticio: 2 usuarias y los 8 servicios.
  - Ingreso con usuario → `<usuario>@usuarios.lunara.invalid`, registro público cerrado, contraseña de 8 caracteres o más, sesión persistente, encabezado con la usuaria y "Cerrar sesión".
  - Pruebas: 19 pgTAP, 23 unitarias, 27 e2e.
- **2026-10-24:** D-047 a D-049 (contraseñas con mayúscula, minúscula, número y símbolo; bundle de 700 kB; repo público con los datos de la clínica). T3, parte Supabase:
  - Carlos creó el proyecto y corrió `link`, `db push` y `config push` (solo Auth).
  - Creó las 2 usuarias en el panel y corrió `supabase/datos-iniciales-nube.sql`.
  - Verificado por la API: registro cerrado, ingreso con contraseña activo y tablas inaccesibles sin sesión.
  - El build de producción apunta a la nube; `npm run start:nube` la prueba en local.
- **2026-10-24:** Se evaluó desarrollar sin Docker. `supabase db query --linked` funciona sin Docker, pero un `db reset` desde cero necesitaría un segundo proyecto. Carlos decide mantener Docker para las pruebas (D-050). Se revisó el historial de git y no tiene secretos; `.gitignore` ahora cubre los certificados (D-051).
- **2026-10-24:** D-052 (P-020) y D-053 (ingreso con el correo completo y mensaje para usuaria sin confirmar). `start:nube` arreglado (L-008). P-011: Carlos propone cerrar la sesión tras 4 h sin actividad, Claude lo recomienda; falta su confirmación.
  - T3 terminado: Cloudflare creó un Worker, se agregaron `wrangler.jsonc` y `.node-version` (L-009).
  - Verificado en la URL publicada: todas las rutas responden 200, el ingreso consulta el Supabase de la nube, el service worker se registra y en celular no hay scroll horizontal.
  - Pendiente: e2e con Docker de la prueba del correo completo, y que Carlos ingrese con su usuaria real desde el iPad.
- **2026-10-24:** Carlos ingresó desde el iPad con su usuaria de la nube. D-055 (cierre tras 4 h sin actividad). T4:
  - Migración de configuración, horario, servicios y bucket del logo, con 24 pgTAP nuevas (43 en total).
  - Pantalla Configuración con 3 secciones e interruptor compartido (`shared/toggle-switch`).
  - Pruebas: 46 unitarias y 42 e2e (las que guardan cambios corren solo en escritorio).
  - Se corrigió el diseño en celular: horas en su propia línea y botones de servicio juntos.
- **2026-10-24:** T4 publicado y revisado en la nube con la sesión de Carlos. T5 (D-057):
  - Migración `paciente` con N° de historia por trigger, búsqueda sin acentos (`unaccent`), documento único por clínica y sin borrado; 22 pgTAP nuevas (65 en total).
  - Lista con buscador, formulario con edad en vivo y aviso de cédula, y ficha con pestañas (Datos lista; Citas, Historia y Evoluciones en construcción).
  - Pruebas: 67 unitarias y 58 e2e.
  - El algoritmo de la cédula es el público de módulo 10, no verificado contra el Registro Civil.
- **2026-10-25:** T5 revisado en la nube; nueva propuesta P-021 (aviso de versión nueva). T6 (D-058):
  - Migración `odontograma_registro`, solo inserción, con anulación (`anula_a`) y validaciones de diente FDI, cara, estado y prótesis en una misma fila; 20 pgTAP nuevas (85 en total).
  - Odontograma SVG fiel al Word, panel del diente, paleta de la leyenda, anular y deshacer.
  - Pruebas: 89 unitarias y 70 e2e, incluido el criterio de aceptación (caries, obturación, extracción y corona en 3 toques o menos).
- **2026-10-25:** Crítica de diseño de toda la interfaz con `/impeccable critique`, en dos evaluaciones aisladas: 26/40 ("Aceptable").
  - P1: desbordamiento de 134-200 px en iPad vertical (`shell.html` sin `min-w-0`), panel del diente modal que tapa el odontograma, y huecos de foco y lector de pantalla.
  - P2: formularios (errores sin marcar, pérdida de datos, sin confirmación al registrar) y orden de la ficha (abre en Datos).
  - Informe en `.impeccable/critique/`. Carlos eligió D-059.
- **2026-10-25:** D-059 implementado.
  - Panel acoplado fijo al borde inferior desde 1024 px, sin velo; al abrirlo, el odontograma sube bajo el encabezado y la paleta pasa a mosaicos. Por debajo de 1024 px sigue la hoja modal.
  - Accesibilidad: foco al título al abrir, foco atrapado en la hoja, retorno del foco al diente, foco visible en los dientes y nombres "Endodoncia, por hacer/realizado".
  - Avisos siempre con el diente y aviso de prótesis debajo del dibujo.
  - Pruebas: 93 unitarias, 85 pgTAP y 77 e2e. El detector de diseño quedó limpio en el odontograma.
- **2026-10-25:** iPad vertical (`/impeccable adapt`). Con eso quedan resueltos los 3 P1 de la crítica.
  - `min-w-0` en la columna de contenido del marco: la página ya no se desborda entre 768 y 1023 px.
  - El odontograma tiene un ancho mínimo de 812 px, así que el área táctil de cada diente es de 44 px o más en todos los anchos. Por debajo de 1024 px se desplaza dentro de su tarjeta, con el aviso "Desliza de lado… o gira la pantalla".
  - Nueva e2e que recorre 768, 834, 1024 y 1194 px; 78 e2e en total.
- **2026-10-25:** D-060 implementado (pasada de interfaz).
  - Base: curva y animaciones propias (subir, bajar, aparecer, sello), selección y foco con la marca, transición suave entre páginas y respuesta al presionar los botones.
  - Odontograma: cada marca nueva se dibuja como un trazo y las caras se rellenan con transición; el panel, la hoja y el aviso entran deslizándose.
  - Ficha: encabezado compacto (nombre, N° y edad). Al registrar un paciente, el N° cae como un sello y aparece "Paciente registrado · N°" durante 6 s.
  - Pacientes: lupa en el buscador, conteo ("Mostrando los primeros 50…"), filas encabezadas por el nombre y vacíos que llevan a registrar. El formulario se agrupa en Identificación, Contacto y Otros datos.
  - Pruebas: 95 unitarias, 85 pgTAP y 81 e2e. Configuración en iPad falló dos veces justo después de arrancar Supabase local y pasó al repetir.
- **2026-10-25:** D-061. Pregunta de Carlos: en la hoja, Caries se veía en el diente grande y Endodoncia no. Era una limitación: el diente grande solo pintaba caras.
  - Componente compartido `g[app-figures]` (odontograma y panel). La regla de lint de selectores ahora acepta atributos `app-` para componentes dentro de un `<svg>`.
  - La prótesis total ahora cuenta como "pasa por este diente" en toda su fila (lista de marcas y nombre accesible del diente).
  - Se quitaron las transiciones entre páginas (L-019).
  - Pruebas: 95 unitarias, 85 pgTAP y 82 e2e.
- **2026-10-25:** T7 (D-062).
  - Migración `historia_clinica` (una por paciente, se edita y no se borra) y `firma` (solo inserción, foto de los antecedentes al firmar) con el bucket privado `firma`; 30 pgTAP nuevas (115 en total).
  - Pantalla de la historia con control segmentado compartido (Sí/No, 0-3), hoja de firma compartida (`shared/signature-sheet`, servirá para T8) y aviso de cambios sin guardar.
  - Arreglada la pestaña activa de la ficha, que no se distinguía.
  - Pruebas: 107 unitarias, 115 pgTAP y 94 e2e.
- **2026-10-25:** Auditoría técnica (16/20) y plan D-063. Bloque 1 (robustez): conflicto entre dispositivos, errores comunes, reintento de la firma y diálogo compartido. Pruebas: 119 unitarias, 115 pgTAP y 97 e2e.
- **2026-10-26:** Bloque 2 (CI): `.github/workflows/verificar.yml` corre lint, build, unitarias y pgTAP (`supabase db start` + `test db`) en cada push y PR a main. Las e2e siguen locales. La CI no bloquea el despliegue de Cloudflare: solo avisa. Lockfile completado (L-022).
- **2026-10-26:** Bloque 3 (D-064): migración `auditoria` con triggers y `registrar_apertura`, 22 pgTAP nuevas (137 en total); pantalla "Registro de actividad". Pruebas: 123 unitarias, 137 pgTAP y 103 e2e.
- **2026-11-01:** Bloque 4 (D-065): migración `usuarias` (5 funciones SQL solo para service_role, fila propia visible, `clinica_actual()` nula con contraseña temporal), Edge Function `usuarias` con `deno.lock`, job de Deno en la CI, pantallas Usuarias, Mi cuenta y "Elige tu contraseña". Pruebas: 137 unitarias, 164 pgTAP y e2e de usuarias en iPad, PC y celular.
