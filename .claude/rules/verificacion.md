# Verificación antes de entregar (Definition of Done)

Carlos siempre debe recibir la mejor versión. **Nada se reporta como terminado sin pasar por esta lista.** Si un paso no se pudo ejecutar, dilo explícitamente y explica por qué. Nunca digas "probado" sobre algo que no corrió.

## 1. Verificaciones automáticas (obligatorias)

Ejecuta y lee la salida completa:

1. `npm run lint`: sin errores. No silencies una regla para pasar.
2. `npm run build`: compila sin errores de tipos. TypeScript estricto; sin `any` nuevos y sin `@ts-ignore`.
3. `npm test`: pruebas unitarias en verde. Toda lógica nueva lleva su prueba: validaciones, cálculo de edad, duración de citas, solapamientos, reglas del odontograma.
4. `npx supabase db reset && npx supabase test db`: migraciones limpias desde cero y pruebas pgTAP en verde. Si tocaste la base, debe haber pruebas para:
   - un usuario de otra clínica no lee ni escribe nada;
   - un usuario desactivado no accede a nada, y nadie puede desactivar a la propietaria;
   - UPDATE y DELETE en `evolucion`, `firma`, `odontograma_registro` y `auditoria` fallan.
5. `npm run e2e`: Playwright en al menos tres proyectos:
   - iPad horizontal (por ejemplo `iPad Pro 11 landscape`);
   - escritorio (`Desktop Chrome`);
   - celular (por ejemplo `Pixel 7`).

Si no se pudo correr un paso, dilo.

## 2. Verificación visual (cuando hay cambios de interfaz)

1. Levanta la app y recorre el flujo afectado como lo haría la odontóloga.
2. Toma capturas en iPad horizontal, PC y celular, y **míralas** antes de entregar. Revisa:
   - nada se corta ni se sale de la pantalla;
   - no hay scroll horizontal;
   - los botones miden 44 px o más;
   - todos los textos están en español;
   - no hay errores en la consola del navegador.
3. **Odontograma e historia clínica:** compara contra `docs/referencia/` (mismos campos, mismo orden, misma simbología). Cualquier diferencia es un error o una P- pendiente.
4. **PDF:** genera uno y ábrelo. Debe parecerse al Word en encabezado, secciones, odontograma y tabla de evoluciones.

## 3. Revisión crítica del propio trabajo

Relee el diff completo como un revisor exigente:
- ¿Cumple exactamente lo pedido, sin agregar funciones no aprobadas (P-)?
- ¿Contradice alguna decisión D- de `memory.md`?
- ¿Hay casos borde sin cubrir? Por ejemplo: paciente sin cédula, cita a medianoche, conexión caída a mitad de guardar, doble toque en "Guardar".
- ¿Hay código muerto, duplicado, `console.log`, TODOs sin registrar o textos sueltos?
- ¿Respeta `.claude/rules/seguridad-y-datos.md`?

Corrige lo que encuentres y **vuelve a correr las verificaciones de la sección 1**.

## 4. Si algo falla

- Corrige la causa, no el síntoma. No borres ni saltes una prueba para que pase.
- Si después de 2 intentos sigue fallando, detente y explícale a Carlos qué probaste y qué observaste.
- Si el error pudo evitarse, registra una lección L- en `memory.md`.

## 5. Formato de entrega

```
Qué hice: …
Cómo lo verifiqué:
- lint ✔ | build ✔ | test ✔ (N pruebas) | db test ✔ | e2e ✔ (iPad, PC, celular)
- Capturas revisadas: …
Pendiente / a decidir: …
memory.md: actualizado (D-/P-/Q-/L- agregados: …)
```
