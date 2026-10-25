-- SOLO datos ficticios, para Supabase local (`npx supabase db reset`).
-- Usuarias de prueba (las mismas que usa e2e/datos-prueba.ts):
--   principal / Principal-Demo-2026  (propietaria)
--   suplente  / Suplente-Demo-2026
-- El inicio de sesión convierte el usuario en <usuario>@usuarios.lunara.invalid (D-017).

insert into public.clinica (
  id, nombre_comercial, ciudad, encabezado_linea_1, encabezado_linea_2, pausa_inicio, pausa_fin
) values (
  'c0000000-0000-4000-8000-000000000001', 'Smile Dental Studio', 'Santa Rosa',
  'OD. PRINCIPAL (DEMO)', 'DENTAL STUDIO', '12:00', '13:00'
);

-- Horario de atención (D-034): lunes a sábado de 9:00 a 17:30; domingo sin fila = no se atiende.
insert into public.horario_atencion (clinica_id, dia_semana, abre, cierra)
select 'c0000000-0000-4000-8000-000000000001', dia, '09:00', '17:30'
from generate_series(1, 6) as dia;

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token
)
select
  '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
  extensions.crypt(u.clave, extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(),
  '', '', '', '', '', '', '', ''
from (values
  ('d0000000-0000-4000-8000-000000000001'::uuid, 'principal@usuarios.lunara.invalid', 'Principal-Demo-2026'),
  ('d0000000-0000-4000-8000-000000000002'::uuid, 'suplente@usuarios.lunara.invalid', 'Suplente-Demo-2026')
) as u (id, email, clave);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select
  gen_random_uuid(), u.id, u.id::text,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email', now(), now(), now()
from auth.users u
where u.email like '%@usuarios.lunara.invalid';

insert into public.usuario (id, clinica_id, nombre_usuario, nombre, es_propietaria) values
  ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'principal', 'Od. Principal (demo)', true),
  ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'suplente', 'Od. Suplente (demo)', false);

-- Pacientes ficticios. Las cédulas son inventadas y pasan el dígito verificador.
insert into public.paciente (
  clinica_id, nombres, apellidos, tipo_documento, numero_documento, fecha_nacimiento, profesion,
  celular, canal_llegada
) values
  ('c0000000-0000-4000-8000-000000000001', 'María José', 'Prueba Uno', 'cedula', '1700000019',
   '1990-05-15', 'Docente', '0990000001', 'whatsapp'),
  ('c0000000-0000-4000-8000-000000000001', 'Luis Andrés', 'Demo Dos', 'pasaporte', 'PD1234567',
   '1985-11-30', null, '0990000002', 'instagram'),
  ('c0000000-0000-4000-8000-000000000001', 'Sofía', 'Prueba Tres', 'sin_documento', null,
   (current_date - interval '8 months')::date, null, '0990000003', 'referido');

-- Servicios iniciales (D-035), en el orden de la clínica.
insert into public.servicio (clinica_id, nombre, orden)
select 'c0000000-0000-4000-8000-000000000001', s.nombre, s.orden
from (values
  (1, 'Ortodoncia preventiva'),
  (2, 'Restauraciones dentales'),
  (3, 'Blanqueamiento dental'),
  (4, 'Extracciones simples y de muelas del juicio'),
  (5, 'Prótesis dental'),
  (6, 'Endodoncia'),
  (7, 'Diseño de sonrisa'),
  (8, 'Ortodoncia convencional y especializada')
) as s (orden, nombre);
