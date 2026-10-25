-- Pacientes: N° de historia correlativo, RLS, validaciones y sin borrado (RF-05 a RF-08). Se deshace al final.
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email) values
  ('a1000000-0000-4000-8000-000000000003', 'a1@pac.invalid'),
  ('a3000000-0000-4000-8000-000000000003', 'a3@pac.invalid'),
  ('b1000000-0000-4000-8000-000000000003', 'b1@pac.invalid');

insert into public.clinica (id, nombre_comercial) values
  ('aaaaaaaa-0000-4000-8000-000000000003', 'Clínica Pac A'),
  ('bbbbbbbb-0000-4000-8000-000000000003', 'Clínica Pac B');

insert into public.usuario (id, clinica_id, nombre_usuario, nombre, activo, es_propietaria) values
  ('a1000000-0000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000003', 'pac.a1', 'Propietaria A', true, true),
  ('a3000000-0000-4000-8000-000000000003', 'aaaaaaaa-0000-4000-8000-000000000003', 'pac.a3', 'Desactivada A', false, false),
  ('b1000000-0000-4000-8000-000000000003', 'bbbbbbbb-0000-4000-8000-000000000003', 'pac.b1', 'Propietaria B', true, true);

insert into public.paciente (id, clinica_id, nombres, apellidos, tipo_documento, numero_documento, fecha_nacimiento, celular) values
  ('9b000000-0000-4000-8000-000000000003', 'bbbbbbbb-0000-4000-8000-000000000003', 'Paciente', 'De B', 'cedula', '0900000027', '1980-01-01', '0990000101');

-- Usuaria activa de A ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000003","role":"authenticated"}';

select results_eq(
  $$insert into public.paciente (nombres, apellidos, tipo_documento, numero_documento, fecha_nacimiento, celular)
    values ('José', 'Pérez Prueba', 'cedula', '1700000019', '1990-05-15', '0990000102')
    returning numero_historia, clinica_id, creado_por$$,
  $$values (1, 'aaaaaaaa-0000-4000-8000-000000000003'::uuid, 'a1000000-0000-4000-8000-000000000003'::uuid)$$,
  'el primer paciente de la clínica recibe el N° 1, su clínica y quién lo registró'
);
select results_eq(
  $$insert into public.paciente (nombres, apellidos, tipo_documento, fecha_nacimiento, celular)
    values ('Ana', 'Sin Documento', 'sin_documento', '2020-02-29', '0990000103')
    returning numero_historia$$,
  $$values (2)$$,
  'el siguiente recibe el N° 2 (correlativo por clínica, D-041)'
);
select results_eq(
  $$select busqueda from public.paciente where apellidos = 'Pérez Prueba'$$,
  $$values ('jose perez prueba 1700000019 0990000102')$$,
  'la búsqueda va en minúsculas y sin acentos'
);
select throws_ok(
  $$insert into public.paciente (numero_historia, nombres, apellidos, tipo_documento, fecha_nacimiento, celular)
    values (99, 'Intruso', 'Numero', 'sin_documento', '1990-01-01', '0990000104')$$,
  '42501',
  null,
  'nadie elige el N° de historia a mano'
);
select results_eq(
  $$update public.paciente set nombres = 'José Luis' where apellidos = 'Pérez Prueba'
    returning numero_historia, actualizado_por$$,
  $$values (1, 'a1000000-0000-4000-8000-000000000003'::uuid)$$,
  'al editar se conserva el N° y queda quién editó'
);

select throws_ok(
  $$insert into public.paciente (nombres, apellidos, tipo_documento, numero_documento, fecha_nacimiento, celular)
    values ('Repetido', 'Prueba', 'cedula', '1700000019', '1990-01-01', '0990000105')$$,
  '23505',
  null,
  'no se repite un documento dentro de la clínica'
);
select lives_ok(
  $$insert into public.paciente (nombres, apellidos, tipo_documento, numero_documento, fecha_nacimiento, celular)
    values ('Mismo', 'Documento', 'cedula', '0900000027', '1990-01-01', '0990000106')$$,
  'otra clínica sí puede tener un paciente con ese documento'
);
select throws_ok(
  $$insert into public.paciente (nombres, apellidos, tipo_documento, numero_documento, fecha_nacimiento, celular)
    values ('Cédula', 'Corta', 'cedula', '170000001', '1990-01-01', '0990000107')$$,
  '23514',
  null,
  'la cédula tiene 10 dígitos'
);
select throws_ok(
  $$insert into public.paciente (nombres, apellidos, tipo_documento, numero_documento, fecha_nacimiento, celular)
    values ('Sin', 'Documento', 'sin_documento', '123', '1990-01-01', '0990000108')$$,
  '23514',
  null,
  '"sin documento" no lleva número'
);
select throws_ok(
  $$insert into public.paciente (nombres, apellidos, tipo_documento, fecha_nacimiento, celular)
    values ('Celular', 'Mal', 'sin_documento', '1990-01-01', '0290000109')$$,
  '23514',
  null,
  'el celular tiene 10 dígitos y empieza con 09'
);
select throws_ok(
  $$insert into public.paciente (nombres, apellidos, tipo_documento, fecha_nacimiento, celular)
    values ('Futuro', 'Prueba', 'sin_documento', current_date + 2, '0990000110')$$,
  'P0001',
  'La fecha de nacimiento no puede ser futura.',
  'la fecha de nacimiento no puede ser futura'
);
select throws_ok(
  $$insert into public.paciente (nombres, apellidos, tipo_documento, fecha_nacimiento, celular, correo)
    values ('Correo', 'Mal', 'sin_documento', '1990-01-01', '0990000111', 'sin-arroba')$$,
  '23514',
  null,
  'el correo, si se escribe, tiene formato de correo'
);

select is(
  (select count(*)::int from public.paciente where clinica_id <> 'aaaaaaaa-0000-4000-8000-000000000003'),
  0,
  'no ve pacientes de otra clínica'
);
select throws_ok(
  $$insert into public.paciente (clinica_id, nombres, apellidos, tipo_documento, fecha_nacimiento, celular)
    values ('bbbbbbbb-0000-4000-8000-000000000003', 'Intruso', 'Prueba', 'sin_documento', '1990-01-01', '0990000112')$$,
  '42501',
  null,
  'no registra pacientes en otra clínica'
);
select is_empty(
  $$update public.paciente set nombres = 'Cambiado' where id = '9b000000-0000-4000-8000-000000000003' returning id$$,
  'no edita pacientes de otra clínica'
);
select is_empty(
  $$delete from public.paciente where apellidos = 'Pérez Prueba' returning id$$,
  'desde la app no se borran pacientes'
);
select results_eq(
  $$update public.paciente set activo = false where apellidos = 'Sin Documento' returning activo$$,
  $$values (false)$$,
  'un paciente se desactiva'
);

-- Usuaria desactivada y sin sesión --------------------------------------------------------------
set local request.jwt.claims = '{"sub":"a3000000-0000-4000-8000-000000000003","role":"authenticated"}';
select is_empty('select id from public.paciente', 'una usuaria desactivada no ve pacientes');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select id from public.paciente', '42501', null, 'sin sesión no se leen pacientes');

-- Con el rol con más privilegios ----------------------------------------------------------------
reset role;

select throws_ok(
  $$delete from public.paciente where id = '9b000000-0000-4000-8000-000000000003'$$,
  'P0001',
  'Los pacientes no se borran: se desactivan.',
  'nadie borra pacientes, ni desde el panel de Supabase'
);
select results_eq(
  $$select numero_historia from public.paciente where clinica_id = 'bbbbbbbb-0000-4000-8000-000000000003'$$,
  $$values (1)$$,
  'la numeración de cada clínica es independiente (A y B tienen su propio N° 1)'
);
select is(
  (select ultimo_numero_historia from public.clinica where id = 'aaaaaaaa-0000-4000-8000-000000000003'),
  3,
  'A registró 3 pacientes y su contador va en 3: los intentos fallidos no gastan números'
);

select * from finish();
rollback;
