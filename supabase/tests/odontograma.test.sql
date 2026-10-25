-- Odontograma: solo inserción, anulación, validaciones y RLS (RF-34 a RF-37). Se deshace al final.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users (id, email) values
  ('a1000000-0000-4000-8000-000000000004', 'a1@odo.invalid'),
  ('a3000000-0000-4000-8000-000000000004', 'a3@odo.invalid'),
  ('b1000000-0000-4000-8000-000000000004', 'b1@odo.invalid');

insert into public.clinica (id, nombre_comercial) values
  ('aaaaaaaa-0000-4000-8000-000000000004', 'Clínica Odo A'),
  ('bbbbbbbb-0000-4000-8000-000000000004', 'Clínica Odo B');

insert into public.usuario (id, clinica_id, nombre_usuario, nombre, activo, es_propietaria) values
  ('a1000000-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000004', 'odo.a1', 'Propietaria A', true, true),
  ('a3000000-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000004', 'odo.a3', 'Desactivada A', false, false),
  ('b1000000-0000-4000-8000-000000000004', 'bbbbbbbb-0000-4000-8000-000000000004', 'odo.b1', 'Propietaria B', true, true);

insert into public.paciente (id, clinica_id, nombres, apellidos, tipo_documento, fecha_nacimiento, celular) values
  ('9a000000-0000-4000-8000-000000000004', 'aaaaaaaa-0000-4000-8000-000000000004', 'Paciente', 'De A', 'sin_documento', '1990-01-01', '0990000201'),
  ('9b000000-0000-4000-8000-000000000004', 'bbbbbbbb-0000-4000-8000-000000000004', 'Paciente', 'De B', 'sin_documento', '1990-01-01', '0990000202');

insert into public.odontograma_registro (id, clinica_id, paciente_id, diente, simbolo, estado) values
  ('0b000000-0000-4000-8000-000000000004', 'bbbbbbbb-0000-4000-8000-000000000004', '9b000000-0000-4000-8000-000000000004', 16, 'corona', 'realizado');

-- Usuaria activa de A ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000004","role":"authenticated"}';

select results_eq(
  $$insert into public.odontograma_registro (id, paciente_id, diente, cara, simbolo)
    values ('0a000000-0000-4000-8000-000000000001', '9a000000-0000-4000-8000-000000000004', 16, 'oclusal', 'caries')
    returning clinica_id, registrado_por$$,
  $$values ('aaaaaaaa-0000-4000-8000-000000000004'::uuid, 'a1000000-0000-4000-8000-000000000004'::uuid)$$,
  'marca una caries en una cara; quedan la clínica y la autora (D-037)'
);
select lives_ok(
  $$insert into public.odontograma_registro (paciente_id, diente, simbolo, estado)
    values ('9a000000-0000-4000-8000-000000000004', 46, 'corona', 'por_hacer')$$,
  'marca una corona indicada (diente completo, rojo)'
);
select lives_ok(
  $$insert into public.odontograma_registro (paciente_id, diente, diente_hasta, simbolo, estado)
    values ('9a000000-0000-4000-8000-000000000004', 14, 16, 'protesis_fija', 'por_hacer')$$,
  'marca una prótesis fija de 14 a 16'
);
select lives_ok(
  $$insert into public.odontograma_registro (paciente_id, diente, simbolo)
    values ('9a000000-0000-4000-8000-000000000004', 55, 'extraccion_indicada')$$,
  'marca una extracción indicada en un temporal'
);

select throws_ok(
  $$insert into public.odontograma_registro (paciente_id, diente, simbolo) values ('9a000000-0000-4000-8000-000000000004', 19, 'extraccion_indicada')$$,
  '23514', null, 'el diente 19 no existe en la FDI'
);
select throws_ok(
  $$insert into public.odontograma_registro (paciente_id, diente, simbolo) values ('9a000000-0000-4000-8000-000000000004', 56, 'extraccion_indicada')$$,
  '23514', null, 'el temporal 56 no existe'
);
select throws_ok(
  $$insert into public.odontograma_registro (paciente_id, diente, simbolo) values ('9a000000-0000-4000-8000-000000000004', 16, 'caries')$$,
  '23514', null, 'una caries necesita la cara'
);
select throws_ok(
  $$insert into public.odontograma_registro (paciente_id, diente, cara, simbolo, estado) values ('9a000000-0000-4000-8000-000000000004', 16, 'oclusal', 'corona', 'realizado')$$,
  '23514', null, 'una corona no va en una cara'
);
select throws_ok(
  $$insert into public.odontograma_registro (paciente_id, diente, simbolo) values ('9a000000-0000-4000-8000-000000000004', 16, 'endodoncia')$$,
  '23514', null, 'endodoncia necesita estado (rojo o azul)'
);
select throws_ok(
  $$insert into public.odontograma_registro (paciente_id, diente, diente_hasta, simbolo, estado) values ('9a000000-0000-4000-8000-000000000004', 16, 46, 'protesis_fija', 'por_hacer')$$,
  '23514', null, 'una prótesis no cruza de fila (superior a inferior)'
);

select lives_ok(
  $$insert into public.odontograma_registro (paciente_id, diente, anula_a)
    values ('9a000000-0000-4000-8000-000000000004', 16, '0a000000-0000-4000-8000-000000000001')$$,
  'una marca equivocada se anula con un registro nuevo'
);
select throws_ok(
  $$insert into public.odontograma_registro (paciente_id, diente, anula_a)
    values ('9a000000-0000-4000-8000-000000000004', 16, '0a000000-0000-4000-8000-000000000001')$$,
  'P0001', 'Esa marca ya está anulada.', 'una marca no se anula dos veces'
);
select throws_ok(
  $$update public.odontograma_registro set diente = 17 where id = '0a000000-0000-4000-8000-000000000001'$$,
  '42501', null, 'desde la app no se editan marcas (sin permiso de UPDATE)'
);
select throws_ok(
  $$delete from public.odontograma_registro where id = '0a000000-0000-4000-8000-000000000001'$$,
  '42501', null, 'desde la app no se borran marcas (sin permiso de DELETE)'
);

select is(
  (select count(*)::int from public.odontograma_registro where paciente_id = '9b000000-0000-4000-8000-000000000004'),
  0,
  'no ve el odontograma de pacientes de otra clínica'
);
select throws_ok(
  $$insert into public.odontograma_registro (paciente_id, diente, simbolo) values ('9b000000-0000-4000-8000-000000000004', 16, 'extraccion_indicada')$$,
  '42501', null, 'no marca el odontograma de un paciente de otra clínica'
);

-- Usuaria desactivada y sin sesión --------------------------------------------------------------
set local request.jwt.claims = '{"sub":"a3000000-0000-4000-8000-000000000004","role":"authenticated"}';
select is_empty('select id from public.odontograma_registro', 'una usuaria desactivada no ve odontogramas');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select id from public.odontograma_registro', '42501', null, 'sin sesión no se lee el odontograma');

-- Con el rol con más privilegios: ni siquiera desde el panel de Supabase -------------------------
reset role;
select throws_ok(
  $$update public.odontograma_registro set estado = 'por_hacer' where id = '0b000000-0000-4000-8000-000000000004'$$,
  'P0001', null, 'nadie edita una marca'
);
select throws_ok(
  $$delete from public.odontograma_registro where id = '0b000000-0000-4000-8000-000000000004'$$,
  'P0001', null, 'nadie borra una marca'
);

select * from finish();
rollback;
