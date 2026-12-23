# Diseño v4 de Lunara

> Referencia visual vigente (D-066). Prototipo navegable: https://claude.ai/artifact/84JhERSestGZUy3rEjqtVc#page-LunaraAppV4 (privado de Carlos).
> Capturas en `docs/referencia/v4/`. Los pacientes que aparecen son ficticios.
> El prototipo guarda solo la historia y la configuración, y las marcas del odontograma con un botón. **La app no lo copia:** manda D-078.

## Capturas

| Archivo | Pantalla |
|---|---|
| `00-ingreso.png`, `14-sin-conexion.png` | Ingreso, normal y sin conexión |
| `13-menu-cuenta.png` | Menú de la cuenta: Configuración y Cerrar sesión |
| `01-hoy.png` | Hoy: paciente actual, siguientes y evoluciones pendientes |
| `02-agenda-dia.png`, `03-agenda-semana.png` | Agenda |
| `04-pacientes.png` | Lista con buscador, filtros y paginación |
| `05-ficha-resumen.png` | Ficha, pestaña Resumen, con el aviso de antecedentes |
| `06-historia.png` | Historia clínica en el orden del Word |
| `07-odontograma.png` | Odontograma y paleta |
| `08-evoluciones.png`, `09-firma.png` | Evoluciones y firma del paciente |
| `10-configuracion.png` | Configuración |
| `11-celular-hoy.png`, `12-celular-odontograma.png` | Celular |

## Colores

| Uso | Valor |
|---|---|
| Fondo de la app | `#F5F1F2` |
| Tarjetas | `#FFFFFF` |
| Fondo de campos | `#F7F4F5` |
| Botón secundario | `#F0EAEC` |
| Líneas | `#EAE3E5` |
| Borde de campos | `#8F8286` |
| Texto y texto secundario | `#251E20` y `#63585B` |
| Color principal y al presionar | `#7A5656` y `#634545` |
| Selección suave | `#F4E9E9` |
| **Solo** el paciente actual | `#573C3E` |
| Correcto | `#067647` |
| Aviso, sobre `#FDF1DF` | `#9A4A07` |
| Error | `#B42318` |
| Odontograma: rojo y azul | `#E4312B` y `#315BE5` |

En Tailwind van como variables en `@theme` (`src/styles.css`). Ningún componente escribe un color a mano.

## Tipografía

- Títulos: **Quicksand**. Texto: **Nunito Sans**. Archivos `woff2` en `public/fonts/`, sin pedirlos a Google. Licencia OFL: conservar `OFL.txt`.
- Tamaños: 28 (título de pantalla), 20 (título de tarjeta), 17 (texto), 15 (secundario) y 13 (etiquetas). El nombre del paciente actual va a 34.
- Números con ancho fijo (`tabular-nums`) en horas, fechas y cédulas.

## Medidas

- Objetivos táctiles de 44 px o más; botones de 48. Límite conocido del prototipo: en celulares de 360 px o menos, los dientes miden entre 37 y 42 px.
- Tarjetas con radio de 22 px; botones, 14; campos, 12.
- Navegación: barra lateral en iPad y PC; barra inferior en celular.

## Comportamiento

- **Carga:** esqueletos con la forma del contenido, no un texto "Cargando…".
- **Movimiento:** corto (140 a 200 ms) y con alternativa para "reducir movimiento". Sin transiciones entre páginas (L-019).
- **Avisos:** aparecen abajo, no tapan los botones de firma y los de error no llevan un visto verde.
- **Sin conexión:** aviso en todas las pantallas, incluido el ingreso, y "Conexión recuperada" al volver.
- **Ventanas:** se cierran con Escape, el foco entra en ellas y vuelve al botón que las abrió.
- **Salir con algo sin guardar:** siempre avisa.
- **Hoy sin citas:** muestra las del próximo día con citas.
- **Firma:** pantalla completa, con el texto que se firma a la vista. Botón "Firma del paciente" para abrirla y "Volver a la ficha" al terminar.
- **Aviso de antecedentes:** a la derecha de las pestañas; en celular, debajo del nombre.

## Qué cambia respecto a lo programado

| Pantalla | Hoy en el código | v4 |
|---|---|---|
| Marco | Navegación anterior | Barra lateral compacta; "Hoy" en lugar de "Inicio" |
| Pacientes | Hasta 50, sin páginas | Paginación y filtros (D-073) |
| Ficha | Datos, Citas, Historia, Evoluciones | Resumen, Historia clínica, Odontograma, Evoluciones |
| Aviso de antecedentes | No existe | Visible en toda la ficha (D-068) |
| Caries y obturado | Cara pintada | Círculo sobre la cara (D-071) |
| Orden del odontograma | Primero el diente | Primero el símbolo, con paleta fija (D-078) |
| Odontograma en celular | Se desplaza de lado | Un cuadrante a la vez (D-078) |
| Guardado del odontograma, la historia y la configuración | Cada marca al momento; lo demás con botón | **No cambia** (D-078) |
