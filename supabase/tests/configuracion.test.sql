-- Configuración de la clínica, horario, servicios y logo (RF-04, RF-15). Se deshace al final.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

insert into auth.users (id, email) values
  ('a1000000-0000-4000-8000-000000000002', 'a1@config.invalid'),
  ('a3000000-0000-4000-8000-000000000002', 'a3@config.invalid'),
  ('b1000000-0000-4000-8000-000000000002', 'b1@config.invalid');

insert into public.clinica (id, nombre_comercial) values
  ('aaaaaaaa-0000-4000-8000-000000000002', 'Clínica Config A'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 'Clínica Config B');

insert into public.usuario (id, clinica_id, nombre_usuario, nombre, activo, es_propietaria) values
  ('a1000000-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000002', 'config.a1', 'Propietaria A', true, true),
  ('a3000000-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000002', 'config.a3', 'Desactivada A', false, false),
  ('b1000000-0000-4000-8000-000000000002', 'bbbbbbbb-0000-4000-8000-000000000002', 'config.b1', 'Propietaria B', true, true);

insert into public.horario_atencion (clinica_id, dia_semana, abre, cierra) values
  ('aaaaaaaa-0000-4000-8000-000000000002', 1, '09:00', '17:30'),
  ('bbbbbbbb-0000-4000-8000-000000000002', 1, '08:00', '16:00');

insert into public.servicio (id, clinica_id, nombre) values
  ('5a000000-0000-4000-8000-000000000002', 'aaaaaaaa-0000-4000-8000-000000000002', 'Servicio A'),
  ('5b000000-0000-4000-8000-000000000002', 'bbbbbbbb-0000-4000-8000-000000000002', 'Servicio B');

insert into storage.objects (bucket_id, name) values
  ('clinica', 'bbbbbbbb-0000-4000-8000-000000000002/logo');

-- Usuaria activa de A ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000002","role":"authenticated"}';

select results_eq(
  $$update public.clinica set direccion = 'Av. Prueba 123', ciudad = 'Santa Rosa'
    where id = 'aaaaaaaa-0000-4000-8000-000000000002' returning direccion$$,
  $$values ('Av. Prueba 123')$$,
  'edita los datos de su clínica'
);
select is_empty(
  $$update public.clinica set nombre_comercial = 'Cambiada' where id = 'bbbbbbbb-0000-4000-8000-000000000002' returning id$$,
  'no edita otra clínica'
);
select throws_ok(
  $$update public.clinica set creado_en = now() where id = 'aaaaaaaa-0000-4000-8000-000000000002'$$,
  '42501',
  null,
  'no cambia campos que no son de configuración'
);
select throws_ok(
  $$update public.clinica set pausa_inicio = '12:00' where id = 'aaaaaaaa-0000-4000-8000-000000000002'$$,
  '23514',
  null,
  'la pausa necesita inicio y fin'
);
select throws_ok(
  $$update public.clinica set pausa_inicio = '12:15', pausa_fin = '13:00' where id = 'aaaaaaaa-0000-4000-8000-000000000002'$$,
  '23514',
  null,
  'la pausa cae en turnos de 30 minutos'
);
select throws_ok(
  $$update public.clinica set logo_ruta = 'bbbbbbbb-0000-4000-8000-000000000002/logo' where id = 'aaaaaaaa-0000-4000-8000-000000000002'$$,
  '23514',
  null,
  'el logo apunta solo a la carpeta de su clínica'
);

select results_eq(
  'select dia_semana::int from public.horario_atencion',
  $$values (1)$$,
  've solo el horario de su clínica'
);
select throws_ok(
  $$insert into public.horario_atencion (clinica_id, dia_semana, abre, cierra) values ('bbbbbbbb-0000-4000-8000-000000000002', 2, '09:00', '12:00')$$,
  '42501',
  null,
  'no crea horario en otra clínica'
);
select throws_ok(
  $$insert into public.horario_atencion (clinica_id, dia_semana, abre, cierra) values ('aaaaaaaa-0000-4000-8000-000000000002', 2, '17:00', '09:00')$$,
  '23514',
  null,
  'la apertura va antes del cierre'
);
select throws_ok(
  $$insert into public.horario_atencion (clinica_id, dia_semana, abre, cierra) values ('aaaaaaaa-0000-4000-8000-000000000002', 2, '09:15', '12:00')$$,
  '23514',
  null,
  'el horario cae en turnos de 30 minutos'
);

select lives_ok(
  $$select public.guardar_horario(
      '[{"dia_semana": 1, "abre": "08:00", "cierra": "12:00"},
        {"dia_semana": 6, "abre": "09:00", "cierra": "13:00"}]',
      '12:00', '12:30')$$,
  'guarda el horario semanal y la pausa juntos'
);
select results_eq(
  'select dia_semana::int, abre, cierra from public.horario_atencion order by dia_semana',
  $$values (1, '08:00'::time, '12:00'::time), (6, '09:00'::time, '13:00'::time)$$,
  'el horario guardado reemplaza al anterior'
);
select results_eq(
  $$select pausa_inicio, pausa_fin from public.clinica where id = 'aaaaaaaa-0000-4000-8000-000000000002'$$,
  $$values ('12:00'::time, '12:30'::time)$$,
  'la pausa queda guardada'
);

select lives_ok(
  $$insert into public.servicio (nombre, orden) values ('Servicio nuevo A', 9)$$,
  'crea un servicio en su clínica (la clínica sale de la sesión)'
);
select results_eq(
  $$select clinica_id from public.servicio where nombre = 'Servicio nuevo A'$$,
  $$values ('aaaaaaaa-0000-4000-8000-000000000002'::uuid)$$,
  'el servicio nuevo queda en su clínica'
);
select throws_ok(
  $$insert into public.servicio (clinica_id, nombre) values ('bbbbbbbb-0000-4000-8000-000000000002', 'Intruso')$$,
  '42501',
  null,
  'no crea servicios en otra clínica'
);
select is_empty(
  $$update public.servicio set activo = false where id = '5b000000-0000-4000-8000-000000000002' returning id$$,
  'no desactiva servicios de otra clínica'
);
select is_empty(
  $$delete from public.servicio where id = '5a000000-0000-4000-8000-000000000002' returning id$$,
  'los servicios no se borran (se desactivan)'
);

select lives_ok(
  $$insert into storage.objects (bucket_id, name) values ('clinica', 'aaaaaaaa-0000-4000-8000-000000000002/logo')$$,
  'sube el logo a la carpeta de su clínica'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('clinica', 'bbbbbbbb-0000-4000-8000-000000000002/otro')$$,
  '42501',
  null,
  'no sube archivos a la carpeta de otra clínica'
);
select is_empty(
  $$select name from storage.objects where bucket_id = 'clinica' and name like 'bbbbbbbb%'$$,
  'no ve archivos de otra clínica'
);

-- Usuaria desactivada ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"a3000000-0000-4000-8000-000000000002","role":"authenticated"}';

select is_empty('select dia_semana from public.horario_atencion', 'una usuaria desactivada no ve el horario');
select throws_ok(
  $$select public.guardar_horario('[]', null, null)$$,
  '42501',
  null,
  'una usuaria desactivada no guarda el horario'
);

-- Sin sesión ------------------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select throws_ok('select dia_semana from public.horario_atencion', '42501', null, 'sin sesión no se lee el horario');

select * from finish();
rollback;
