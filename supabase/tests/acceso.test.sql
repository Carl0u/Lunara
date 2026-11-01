-- Acceso por clínica, usuarias desactivadas y salvaguarda de la propietaria (RNF-02, D-032).
-- Todo corre en una transacción que se deshace al final.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

-- Datos de la prueba: clínica A (propietaria, suplente, desactivada) y clínica B (propietaria).
insert into auth.users (id, email) values
  ('a1000000-0000-4000-8000-000000000001', 'a1@pruebas.invalid'),
  ('a2000000-0000-4000-8000-000000000001', 'a2@pruebas.invalid'),
  ('a3000000-0000-4000-8000-000000000001', 'a3@pruebas.invalid'),
  ('b1000000-0000-4000-8000-000000000001', 'b1@pruebas.invalid');

insert into public.clinica (id, nombre_comercial) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'Clínica Prueba A'),
  ('bbbbbbbb-0000-4000-8000-000000000001', 'Clínica Prueba B');

insert into public.usuario (id, clinica_id, nombre_usuario, nombre, activo, es_propietaria) values
  ('a1000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'prueba.a1', 'Propietaria A', true, true),
  ('a2000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'prueba.a2', 'Suplente A', true, false),
  ('a3000000-0000-4000-8000-000000000001', 'aaaaaaaa-0000-4000-8000-000000000001', 'prueba.a3', 'Desactivada A', false, false),
  ('b1000000-0000-4000-8000-000000000001', 'bbbbbbbb-0000-4000-8000-000000000001', 'prueba.b1', 'Propietaria B', true, true);

insert into public.servicio (clinica_id, nombre) values
  ('aaaaaaaa-0000-4000-8000-000000000001', 'Servicio A'),
  ('bbbbbbbb-0000-4000-8000-000000000001', 'Servicio B');

select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0,
  'RLS activo en todas las tablas de public'
);

-- Propietaria de A ------------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000001","role":"authenticated"}';

select results_eq(
  'select id from public.clinica',
  $$values ('aaaaaaaa-0000-4000-8000-000000000001'::uuid)$$,
  'la propietaria de A ve solo su clínica'
);
select is((select count(*)::int from public.usuario), 3, 've las 3 usuarias de su clínica');
select is(
  (select count(*)::int from public.usuario where clinica_id <> 'aaaaaaaa-0000-4000-8000-000000000001'),
  0,
  'no ve usuarias de otra clínica'
);
select results_eq(
  'select nombre from public.servicio',
  $$values ('Servicio A')$$,
  've solo los servicios de su clínica'
);
select throws_ok(
  $$insert into public.servicio (clinica_id, nombre) values ('bbbbbbbb-0000-4000-8000-000000000001', 'Intruso')$$,
  '42501',
  null,
  'no crea servicios en otra clínica'
);
select is_empty(
  $$update public.clinica set nombre_comercial = 'Cambiada' where id = 'bbbbbbbb-0000-4000-8000-000000000001' returning id$$,
  'no modifica otra clínica'
);
-- Las usuarias solo se cambian con la Edge Function `usuarias` (usuarias.test.sql)
select throws_ok(
  $$update public.usuario set nombre = 'Cambiada' where id = 'b1000000-0000-4000-8000-000000000001'$$,
  '42501',
  null,
  'no modifica usuarias de otra clínica'
);
select throws_ok(
  $$update public.usuario set activo = false where id = 'a1000000-0000-4000-8000-000000000001'$$,
  '42501',
  null,
  'la propietaria no puede desactivarse a sí misma desde la app'
);

-- Suplente de A ---------------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"a2000000-0000-4000-8000-000000000001","role":"authenticated"}';

select results_eq(
  'select id from public.clinica',
  $$values ('aaaaaaaa-0000-4000-8000-000000000001'::uuid)$$,
  'la suplente ve la misma clínica que la propietaria'
);

-- Usuaria desactivada ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"a3000000-0000-4000-8000-000000000001","role":"authenticated"}';

select is_empty('select id from public.clinica', 'una usuaria desactivada no ve la clínica');
select results_eq(
  'select id from public.usuario',
  $$values ('a3000000-0000-4000-8000-000000000001'::uuid)$$,
  'una usuaria desactivada no ve a las demás, solo su propia fila'
);
select is_empty('select id from public.servicio', 'una usuaria desactivada no ve servicios');

-- Sin sesión ------------------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select throws_ok('select id from public.clinica', '42501', null, 'sin sesión no se lee nada');

-- Salvaguardas, probadas con el rol con más privilegios -----------------------------------------
reset role;

select throws_ok(
  $$update public.usuario set activo = false where id = 'a1000000-0000-4000-8000-000000000001'$$,
  'P0001',
  'La cuenta de la propietaria no se puede desactivar.',
  'nadie puede desactivar a la propietaria'
);
select throws_ok(
  $$update public.usuario set es_propietaria = false where id = 'a1000000-0000-4000-8000-000000000001'$$,
  'P0001',
  'La cuenta de la propietaria no se puede desactivar.',
  'nadie puede quitarle la marca de propietaria'
);
select lives_ok(
  $$update public.usuario set activo = false where id = 'a2000000-0000-4000-8000-000000000001'$$,
  'la suplente sí se puede desactivar'
);
select throws_ok(
  $$delete from public.usuario where id = 'a2000000-0000-4000-8000-000000000001'$$,
  'P0001',
  'Las usuarias no se borran: se desactivan.',
  'las usuarias no se borran'
);
select throws_ok(
  $$update public.usuario set es_propietaria = true where id = 'a3000000-0000-4000-8000-000000000001'$$,
  '23505',
  null,
  'solo hay una propietaria por clínica'
);

select * from finish();
rollback;
