# Lunara — Sistema de gestión odontológica

Sistema para que las odontólogas de una clínica lleven historias clínicas, odontograma, agenda, reservas online y (más adelante) facturación electrónica del SRI. Se usa principalmente en iPad y tablet, y también en PC. Clínica piloto: **Smile Dental Studio** (Santa Rosa, El Oro, Ecuador). "Lunara" es un nombre provisional.

Desarrollador y dueño del código: Carlos (una sola persona, en horas libres). Habla con él en **español**, de forma directa y técnica.

## Memoria del proyecto (se carga siempre)

@memory.md

`memory.md` es la fuente de verdad de las decisiones. Si algo de este archivo o del documento de alcance contradice a `memory.md`, gana `memory.md`.

## 1. Antes de cualquier tarea

1. Lee `memory.md` completo: decisiones (D-), propuestas sin confirmar (P-), preguntas abiertas (Q-) y lecciones aprendidas (L-). Luego revisa en `docs/requisitos.md` los requisitos de la fase en curso.
2. Si la tarea toca una pantalla, revisa `docs/diseno-v4.md` y sus capturas. Si toca historia clínica u odontograma, revisa `docs/referencia/` (el Word original y sus imágenes) antes de escribir código.
3. Revisa el estado del repo: `git status` y `git log --oneline -10`.
4. Confirma que entiendes la tarea. Si es más grande que un cambio pequeño (más de ~3 archivos, una migración o una pantalla nueva), presenta primero un plan corto y espera el visto bueno de Carlos.

## 2. Regla de oro: no inventar

- Solo implementa lo que está en una decisión **D-** de `memory.md`, en un requisito **vigente** de `docs/requisitos.md` (no marcado "Propuesto", "Por confirmar" ni "Eliminado") en la fase que toca, o lo que Carlos pide en la conversación actual.
- Una propuesta **P-** NO está aprobada. No la implementes hasta que Carlos la confirme. Si la confirma, muévela a D-.
- Si falta un dato (un campo, una duración, un texto, un color), **pregunta**. No supongas. Regístralo como **Q-** en `memory.md`.
- Nunca inventes datos clínicos, normativos ni del SRI. Si citas una norma, indica la fuente o di que no está verificada.
- Orden de prioridad de las fuentes:
  1. La instrucción actual de Carlos.
  2. `memory.md`.
  3. `docs/requisitos.md` (copia de la v0.2 del documento de alcance): alcance aprobado por fase.
  4. `docs/referencia/`.
  5. `docs/diseno-v4.md`: cómo se ve. Si el diseño contradice una D- anterior, no elijas tú: mira D-078 y, si no está ahí, pregunta.

## 3. Stack

| Capa | Tecnología |
|---|---|
| Frontend | Angular 22, siempre la última versión estable (componentes standalone, signals, sin zone.js), TypeScript estricto en la versión que pida Angular (L-026), Tailwind CSS 4, PWA |
| Backend | Supabase: PostgreSQL + RLS, Auth, Storage, Edge Functions (Deno). En la demo no hay backend propio. |
| Hosting | Cloudflare Workers, solo archivos estáticos (D-054, D-077). Supabase gratuito solo para la demo; Supabase Pro antes de usar datos reales. |
| Pruebas | Unitarias con Vitest, e2e con Playwright, base de datos con pgTAP (`supabase test db`), Edge Functions con Deno |

## 4. Comandos

> Los scripts se crean al iniciar el proyecto. Si un comando no existe todavía, créalo en `package.json` y actualiza esta tabla. No inventes un comando que no hayas comprobado.

| Para qué | Comando |
|---|---|
| Servidor local | `npm start` (base local) · `npm run start:nube` (puerto 4400, contra el proyecto en la nube, sin Docker ni service worker) |
| Migraciones a la nube | `npx supabase db push` (proyecto `zbspbiqsdarfkiyvusnt`; pide la contraseña de la base, así que lo corre Carlos) |
| Supabase local | `npx supabase start` / `npm run db:reset` (requieren Docker Desktop abierto). Studio: http://127.0.0.1:54323 |
| Tipos de la base | `npm run db:types` (después de cada migración; genera `src/app/core/database.types.ts`) |
| Lint | `npm run lint` (incluye `e2e/`) |
| Tipos y build | `npm run build` |
| Pruebas unitarias | `npm test` (una pasada); `npm run test:watch` mientras se programa |
| Pruebas de base de datos (RLS) | `npm run test:db` (`supabase test db`; requiere Supabase local levantado) |
| e2e (iPad, PC, celular) | `npm run e2e` (requiere Supabase local con el seed; la primera vez: `npx playwright install chromium webkit`). Las capturas quedan en `test-results/capturas/` |
| Todo junto | `npm run verify` (lint + build + test + test:db + e2e; requiere Supabase local levantado) |

## 5. Estructura del repositorio

```
/
├── CLAUDE.md                 ← este archivo
├── memory.md                 ← decisiones y lecciones (se actualiza siempre)
├── .claude/rules/            ← reglas detalladas (dominio, seguridad, verificación)
├── docs/
│   ├── requisitos.md         ← requisitos funcionales y no funcionales por fase
│   ├── arquitectura.md       ← hexagonal por funcionalidad: capas, fronteras y SOLID
│   ├── diseno-v4.md          ← colores, tipografía, pantallas y comportamiento
│   ├── referencia/           ← Word original, imágenes y capturas de la v4
│   └── memory-archivo.md     ← entradas viejas de memory.md (no se carga)
├── src/app/
│   ├── core/                 ← auth, guards, cliente Supabase, interceptores
│   ├── shared/               ← componentes UI reutilizables (botón, modal, firma)
│   └── features/
│       ├── pacientes/
│       ├── agenda/
│       ├── historia-clinica/
│       ├── odontograma/
│       ├── evoluciones/
│       ├── reportes/
│       └── reservas-publicas/  ← fase 2
├── supabase/
│   ├── migrations/           ← un archivo SQL por cambio de esquema
│   ├── tests/                ← pruebas pgTAP (RLS y reglas de negocio)
│   ├── seed.sql              ← SOLO datos ficticios
│   └── functions/            ← Edge Functions (SRI en la fase 3)
└── e2e/                      ← pruebas Playwright
```

## 6. Convenciones de código

- **Nombres:**
  - Tablas y columnas en español, en snake_case: `paciente`, `cita`, `evolucion`, `clinica_id`.
  - Modelos TypeScript del dominio con los mismos nombres en camelCase.
  - El resto del código (servicios, utilidades) en inglés.
- **Textos de la interfaz:** español de Ecuador. Fechas en `dd/mm/aaaa`, moneda en USD, zona horaria `America/Guayaquil`. No pongas textos sueltos dentro de los componentes: van en un archivo de constantes por feature.
- **Componentes:**
  - Standalone, con `ChangeDetectionStrategy.OnPush` y signals para el estado.
  - Nada de lógica de negocio en las plantillas.
- **Táctil primero:**
  - Objetivos táctiles de al menos 44×44 px.
  - Nada que dependa de hover.
  - Las acciones frecuentes deben resolverse en máximo 3 toques.
- **Base de datos:**
  - Todo cambio de esquema va en una migración nueva dentro de `supabase/migrations/`. Nunca edites una migración ya aplicada.
  - Toda tabla nueva lleva `clinica_id`, RLS activado y su prueba pgTAP.
- **Commits** pequeños, en español e imperativo: `Agrega validación de horario en citas`.
- **Arquitectura (D-067, D-076):** hexagonal por funcionalidad y principios SOLID. Lee `docs/arquitectura.md` antes de crear o mover archivos en `features/`: es obligatorio para el código nuevo. Lo existente se reordena solo al pasar su pantalla a la v4.
- **Dependencias:** no agregues una librería sin explicar por qué y sin preguntar antes.

## 7. Reglas no negociables

Los detalles están en `.claude/rules/seguridad-y-datos.md`.

- **Nunca hay datos reales de pacientes** en desarrollo, en la demo ni en el seed. Todo dato es ficticio.
- **La `service_role` key de Supabase nunca va en el frontend** ni en un archivo versionado.
- **Toda tabla lleva RLS** y filtra por `clinica_id` y rol.
- **Evoluciones, firmas, registros del odontograma y auditoría no se editan ni se borran.** Se corrigen con un registro nuevo.
- **Pacientes y usuarios no se borran:** se desactivan.
- **La firma electrónica `.p12` y su clave** (fase 3) solo viven cifradas en el servidor.
- **Secretos** solo en `.env.local`, que está en `.gitignore`.

## 8. Flujo de trabajo de cada tarea

1. **Entender:** lee `memory.md`, el código relacionado y la referencia.
2. **Planificar:** para tareas medianas o grandes, muestra un plan breve y espera aprobación.
3. **Implementar** en pasos pequeños que se puedan verificar.
4. **Verificar:** sigue `.claude/rules/verificacion.md` completo. **No le entregues nada a Carlos sin verificarlo.** Si algo falla, corrígelo y vuelve a verificar; no lo reportes como terminado.
5. **Revisar con ojos críticos:** relee el diff como si fuera el de otra persona. ¿Hay código muerto, duplicado, textos sin traducir, casos borde sin cubrir o algo que contradice a `memory.md`?
6. **Actualizar `memory.md`:** decisiones nuevas, estado y lecciones (ver §10).
7. **Entregar** con este formato:
   - **Qué hice:** 2 a 4 líneas.
   - **Cómo lo verifiqué:** los comandos que corrieron, sus resultados y las capturas revisadas.
   - **Qué queda pendiente o qué decidir:** si aplica.

## 9. Método de aprendizaje continuo

El objetivo es no repetir nunca el mismo error. Funciona así:

1. **Cuándo se registra una lección:**
   - Carlos corrige algo ("no, así no", "te dije que…").
   - Una verificación falla por un error que pudo evitarse.
   - Descubres algo no obvio del proyecto (una limitación de Supabase, un detalle del odontograma, un comando que no funciona).
2. **Qué haces en ese momento:** agrega una entrada **L-** en la sección "Lecciones aprendidas" de `memory.md`, con este formato:
   `L-NNN · AAAA-MM-DD · Contexto breve → Regla concreta a seguir desde ahora`
3. **La regla debe ser accionable y verificable.** "Tener más cuidado" no sirve. "Antes de crear una tabla, escribir su prueba pgTAP de RLS" sí sirve.
4. **Si una lección se repite 2 veces**, propónle a Carlos subirla a este `CLAUDE.md` o a `.claude/rules/`. **No edites `CLAUDE.md` ni `.claude/rules/` sin su aprobación.** `memory.md` sí lo actualizas tú.
5. **Al iniciar cada sesión**, aplica todas las lecciones L- vigentes antes de empezar.
6. **Si una lección deja de ser válida** (por ejemplo, cambió una decisión), márcala como `[OBSOLETA]` con la fecha y el motivo. No la borres.

## 10. Cómo mantener `memory.md`

- **Actualízalo al terminar cada tarea**, aunque solo sea el "Registro de sesiones".
- **Solo lo IMPORTANTE:** decisiones de producto o arquitectura, cambios de alcance, datos confirmados por la clínica, problemas resueltos que costaron tiempo y lecciones. Nada de detalles de implementación que ya están en el código.
- **No reescribas el historial.** Si una decisión cambia, agrega la nueva con su fecha y marca la anterior como `[REEMPLAZADA por D-NNN]`.
- **Cada entrada lleva su fuente:** "Carlos", "clínica vía Carlos" o "verificado en [fuente]". Nada sin fuente.
- **Tamaño:** mantenlo por debajo de ~300 líneas. Cuando crezca, mueve el registro de sesiones viejo a `docs/memory-archivo.md` (ese archivo no se carga solo; consúltalo cuando haga falta).

## 11. Cuándo detenerse y preguntar

- **La tarea contradice una decisión D-** o depende de una propuesta P- sin confirmar.
- **El cambio es difícil de revertir:** borrar datos, cambiar el esquema de una tabla con datos o tocar la configuración de producción.
- **Algo afecta la normativa:** LOPDP, AM 5216 del MSP o el SRI.
- **Dos intentos de arreglar lo mismo fallaron.** Explica qué probaste y qué observaste.
