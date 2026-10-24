# Seguridad y datos

Datos de salud = datos sensibles (LOPDP). Acceso con clave personal y trazabilidad (AM 5216 del MSP, arts. 8, 14, 15 y 27). Estas reglas aplican a todo el código y todas las migraciones.

## Supabase

- **Llaves:** el frontend usa solo la `anon` key. La `service_role` key solo vive en Edge Functions, como secreto de Supabase. Nunca va en `src/`, `.env` versionados, logs ni capturas.
- **RLS activado en TODAS las tablas** del esquema `public`. Una tabla sin políticas no se fusiona.
- **Funciones auxiliares** (`security definer`, `search_path` fijo) que leen el usuario autenticado:
  - `app.clinica_actual()` devuelve el `clinica_id` de la tabla `usuario` para `auth.uid()`.
  - Hoy hay un solo nivel de permisos (D-032). No crees roles nuevos sin una decisión en `memory.md`.
- **Toda política filtra** `clinica_id = app.clinica_actual()` y exige un usuario activo.
- **Tablas de solo inserción** (`evolucion`, `firma`, `odontograma_registro`, `auditoria`):
  - Sin políticas de UPDATE ni DELETE.
  - Además, un trigger que lance una excepción si alguien lo intenta.
- **Borrado lógico:** `paciente` y `usuario` no se borran, se desactivan (`activo = false`).
- **Storage:**
  - Buckets privados. La ruta es `clinica_id/paciente_id/archivo`, con políticas sobre `storage.objects` que validan el primer segmento.
  - Para mostrar archivos se usan URLs firmadas de corta duración.
- **Migraciones:** un archivo por cambio. Nunca se edita una migración aplicada. Cada tabla o política nueva lleva su prueba pgTAP en `supabase/tests/`.
- **Auth (D-017):** el usuario escribe un nombre de usuario y el frontend lo convierte en un correo interno sintético para `signInWithPassword`. Cualquier usuaria activa crea usuarios y restablece contraseñas mediante una Edge Function que valida la sesión (D-032).

## Datos de prueba

- **Ningún dato real.** Usa nombres claramente ficticios (por ejemplo "Paciente Prueba 01") y cédulas de prueba generadas para pasar la validación, nunca de personas reales.
- **Aviso permanente en la demo:** "Datos de prueba, no ingresar pacientes reales".

## Frontend

- **Sin datos de pacientes fuera de la base:** no guardes datos de pacientes en `localStorage` ni en `sessionStorage`. El caché offline, si se implementa (RNF-12), va cifrado y requiere aprobación.
- **Sin logs con datos personales:** ni `console.log`, ni mensajes de error, ni analítica.
- **Inactividad:** el bloqueo por inactividad y la sesión persistente dependen de P-011 (sin confirmar). No lo implementes hasta que pase a D-.

## Antes de datos reales (fase 2)

Nada de esto es opcional para pasar de la demo al piloto:
- Supabase Pro con respaldos diarios, y una exportación mensual fuera de Supabase.
- Auditoría por triggers: quién vio, creó o cambió cada historia, y cuándo.
- Política de privacidad, consentimiento registrado y aviso de transferencia internacional (los servidores están fuera de Ecuador).
- Archivo pasivo de historias sin atención en 5 años. **Nunca se borran.**

## Fase 3 (SRI)

- **Firma .p12:** el archivo y su clave van cifrados en el servidor y solo se usan dentro de la Edge Function que firma el XML.
- **Ambientes:** todo se prueba primero en el ambiente de pruebas del SRI.
