# Arquitectura de Lunara

> **Estado: APROBADA (D-076, Carlos, 2026-12-22).** Obligatoria para el código nuevo.
> Objetivo (D-067): código fácil de leer y de actualizar durante años, hecho y mantenido por una sola persona.

## 1. En una frase

**Arquitectura hexagonal (puertos y adaptadores), organizada por funcionalidad:** cada una (pacientes, agenda, odontograma…) tiene su dominio en el centro, y Angular y Supabase se conectan desde afuera. Las reglas que protegen los datos viven en PostgreSQL; las reglas que guían a la odontóloga, en TypeScript puro.

No hay microservicios, ni backend propio, ni una librería de estado (NgRx): para dos usuarias y un desarrollador, eso agrega trabajo sin resolver ningún problema actual.

## 2. Qué hay hoy (revisado el 2026-12-22)

**Lo que ya está bien y se conserva**

- Carpetas por funcionalidad; `core/` y `shared/` no importan nada de `features/`.
- Reglas en funciones puras con pruebas: `marks.ts`, `cedula.ts`, `schedule.ts`, `mapping.ts`.
- Supabase se usa solo desde los servicios, nunca desde una pantalla, y los errores se traducen a un modelo propio (`core/app-error.ts`).
- RLS, solo inserción y auditoría en la base, con pruebas pgTAP.

**Lo que complicaría crecer**

| Principio | Dónde se ve | Consecuencia |
|---|---|---|
| **S** (una sola responsabilidad) | `historia-page.ts` (306 líneas) maneja formulario, guardado, conflicto, firma y avisos. `odontogram.ts` (230) es parecido. | Cambiar la firma obliga a tocar la pantalla de la historia. |
| **O** (abierto a extensión) | Un símbolo del odontograma está repartido entre `marks.ts`, `palette.ts`, `symbol-icon.ts` y `texts.ts`. | Si la odontóloga pide un cambio (Q-023), hay que acordarse de cuatro archivos. |
| **I** (interfaces pequeñas) | `AuditoriaService` registra aperturas **y** consulta el historial. | La ficha del paciente depende de toda la auditoría para usar una sola función. |
| **D** (depender de contratos) | Las pantallas inyectan el servicio concreto de Supabase. Los modelos salen de `database.types.ts`. | Un cambio en una columna puede llegar hasta la pantalla. |
| Dependencias en círculo | `pacientes` usa `auditoria`, y `auditoria` usa `pacientes`. | Ninguna de las dos se entiende ni se prueba por separado. |

La **L** (sustitución) no tiene un problema hoy. Se cuida haciendo que cada repositorio y su doble de prueba cumplan el mismo contrato.

## 3. Capas

| En hexagonal | Carpeta | Ejemplo |
|---|---|---|
| Dominio | `domain/` | No se agenda en la pausa de almuerzo |
| Casos de uso | `application/` | Agendar una cita |
| Puerto de salida | `application/ports/` | `CitasRepository` |
| Adaptador de salida | `infrastructure/` | `SupabaseCitasRepository` |
| Adaptador de entrada | `ui/` | La pantalla de la agenda |

```
src/app/features/agenda/
├── domain/              Modelos y reglas. TypeScript puro: sin Angular ni Supabase.
│   ├── cita.ts
│   └── reglas-agenda.ts             (+ .spec.ts)
├── application/         Casos de uso y estado de la pantalla (signals).
│   ├── ports/
│   │   └── citas-repository.ts      abstract class: el puerto
│   └── agenda-store.ts              (+ .spec.ts)
├── infrastructure/      Supabase. El único lugar que conoce tablas y columnas.
│   ├── supabase-citas-repository.ts
│   └── cita-mapper.ts
├── ui/                  Páginas y componentes. Muestran y avisan; no deciden reglas.
├── texts.ts
├── agenda.routes.ts     Conecta cada puerto con su adaptador
└── index.ts             Lo único que otras funcionalidades pueden importar
```

Las dependencias apuntan siempre hacia el dominio:

| Capa | Puede usar | No puede usar |
|---|---|---|
| `ui` | `application`, `domain`, `shared` | `infrastructure`, Supabase |
| `infrastructure` | `application/ports`, `domain`, `core` | `ui` |
| `application` | `domain`, `core` (sesión, errores) | `infrastructure`, `ui`, Supabase |
| `domain` | nada más que otro código puro | Angular, Supabase, el resto de capas |

### Tres excepciones a la hexagonal estricta (D-076)

1. **Sin puertos de entrada.** Los casos de uso solo los llaman las pantallas de Angular; una interfaz delante de cada uno serían archivos sin beneficio. Si aparece otra entrada, se revisa.
2. **Las reglas que protegen los datos también van en PostgreSQL.** El navegador habla directo con Supabase, así que una regla que solo esté en TypeScript se puede saltar (ver la sección 5).
3. **`application` usa signals e `inject` de Angular.** Aislarla obligaría a duplicar el estado de cada pantalla. `domain` sí queda libre de Angular.

**Solo las capas necesarias:** agenda, evoluciones, historia y odontograma llevan las cuatro. Un módulo sin reglas propias, como la lista de servicios, no lleva `domain/`. Nunca se crea una carpeta vacía ni una clase que solo reenvía llamadas.

### El puerto y su adaptador

```ts
// application/ports/citas-repository.ts
export abstract class CitasRepository {
  abstract delDia(fecha: string): Promise<Cita[]>;
  abstract agendar(cita: NuevaCita): Promise<Cita>;
}

// agenda.routes.ts
providers: [{ provide: CitasRepository, useClass: SupabaseCitasRepository }];
```

Las pruebas del store usan un repositorio en memoria: no necesitan Docker ni simular a Supabase.

## 4. SOLID, en la práctica

- **S:** cada archivo tiene un solo motivo para cambiar. Señal de alarma: un componente de más de ~200 líneas o que necesita la palabra "y" para describirlo.
- **O:** lo que la clínica puede cambiar va en **datos**, no en `if`. Los servicios y el horario ya están en la base. Los símbolos del odontograma pasan a un **catálogo único** (`domain/simbolos.ts`: color, dónde se aplica, forma, a cuál reemplaza y nombre).
- **L:** el repositorio de Supabase y el de prueba pasan las mismas pruebas de contrato: mismos resultados y mismos `AppError`.
- **I:** contratos pequeños, según quien los usa. `RegistroDeAperturas` (lo usa la ficha) se separa de `ConsultaDeAuditoria` (lo usa la pantalla de actividad).
- **D:** `application` define el puerto e `infrastructure` lo cumple. Cambiar Supabase afecta sobre todo a `infrastructure/` y a las reglas de PostgreSQL.

## 5. Dónde va cada regla

| Tipo de regla | Dónde | Ejemplo |
|---|---|---|
| Si se rompe, daña datos o la ley | **PostgreSQL**, y la pantalla solo la anticipa | Dos citas a la misma hora, editar una evolución firmada, ver otra clínica |
| Ayuda a escribir bien | `domain/` | Dígito de la cédula, fecha futura, horas libres |
| Cómo se muestra | `ui/` | Esqueletos, avisos, orden de las pestañas |

Operaciones que deben ocurrir **juntas o no ocurrir** van en una función SQL:

- `firmar_evolucion`: guarda la firma y la evolución, y pasa la cita de hoy a atendida (D-070).
- Choque de citas: restricción `exclude using gist` sobre clínica y rango de horas. Así, dos dispositivos agendando a la vez tampoco chocan.

## 6. Dependencias entre funcionalidades

Solo hacia abajo y siempre por `index.ts`:

```
hoy ──────────► agenda, evoluciones, pacientes
evoluciones ──► agenda, pacientes
historia ─────► odontograma, pacientes
agenda ───────► pacientes
auditoria ────► historia, odontograma, pacientes
pacientes, odontograma ──► core y shared
```

Para romper el círculo actual: `searchTerms` pasa a `shared/`, y registrar la apertura de una ficha pasa a `core/`.

## 7. Fronteras que se revisan solas

Una arquitectura que depende de la memoria se pierde. Esta configuración va en `eslint.config.js`, usa solo ESLint (sin dependencias nuevas) y corre con `npm run lint` y en la CI. Se probó el 2026-12-22 en una copia: rechaza los cinco cruces de ejemplo y el código actual pasa sin errores.

```js
...[
  {
    files: ['src/app/features/*/domain/**/*.ts'],
    deny: ['@angular/*', '@supabase/*', 'rxjs', 'rxjs/*', '**/core/supabase', '**/core/database.types', '**/application/**', '**/infrastructure/**', '**/ui/**'],
    why: 'domain/ es TypeScript puro: sin Angular, sin Supabase y sin las otras capas.',
  },
  {
    files: ['src/app/features/*/application/**/*.ts'],
    deny: ['@supabase/*', '**/core/supabase', '**/core/database.types', '**/infrastructure/**', '**/ui/**'],
    why: 'application/ habla con los datos por sus puertos, no por Supabase.',
  },
  {
    files: ['src/app/features/*/infrastructure/**/*.ts'],
    deny: ['**/ui/**'],
    why: 'infrastructure/ no conoce las pantallas.',
  },
  {
    files: ['src/app/features/*/ui/**/*.ts'],
    deny: ['@supabase/*', '**/core/supabase', '**/core/database.types', '**/infrastructure/**'],
    why: 'ui/ solo usa application/ y domain/.',
  },
  {
    files: ['src/app/core/**/*.ts', 'src/app/shared/**/*.ts'],
    deny: ['**/features/**'],
    why: 'core/ y shared/ no conocen las funcionalidades.',
  },
].map(({ files, deny, why }) => ({
  files,
  ignores: ['**/*.spec.ts'],
  rules: { 'no-restricted-imports': ['error', { patterns: [{ group: deny, message: why }] }] },
})),
```

Lo que **no** revisa todavía: que una funcionalidad importe a otra solo por su `index.ts`, ni los círculos. Hasta agregarlo, se mira en la revisión del diff.

## 8. Pruebas por capa

| Capa | Herramienta | Qué se prueba |
|---|---|---|
| `domain` | Vitest | Todas las reglas y sus casos límite |
| `application` | Vitest con repositorio en memoria | Guardar, fallar, conflicto, sin conexión |
| `infrastructure` y SQL | Contrato del repositorio y pgTAP en Supabase local | RLS, solo inserción, choques, transacciones |
| `ui` | Playwright en iPad, PC y celular | Los recorridos de la odontóloga |

Cada error que aparezca en uso real entra primero como una prueba que falla, y después se corrige.

## 9. Cómo se adopta

No se reescribe lo que funciona. Reglas:

1. **Código nuevo** (agenda, evoluciones, PDF, Hoy): nace con esta estructura.
2. **Código existente:** se reordena cuando su pantalla se pase a la v4, no antes. Mover y cambiar van en commits separados.
3. Cada paso termina con `npm run verify` en verde.

## 10. Actualizaciones (P-027)

- Una vez al mes: `npm update` y `npm run verify`.
- Angular mayor: con `ng update`, en su propia rama, cuando las dependencias ya la soporten.
- TypeScript: la versión que pida Angular, no la última (L-026).
- Supabase: una migración aplicada nunca se edita; siempre se agrega otra.
