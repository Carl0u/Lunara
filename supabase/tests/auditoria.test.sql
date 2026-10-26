-- Registro de auditoría: los triggers dejan rastro de cada cambio, la apertura de fichas se registra
-- sin repetirse, solo se ve la propia clínica y nadie lo edita ni lo borra (AM 5216). Se deshace.
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email) values
  ('a1000000-0000-4000-8000-000000000006', 'a1@aud.invalid'),
  ('a3000000-0000-4000-8000-000000000006', 'a3@aud.invalid'),
  ('b1000000-0000-4000-8000-000000000006', 'b1@aud.invalid');

insert into public.clinica (id, nombre_comercial) values
  ('aaaaaaaa-0000-4000-8000-000000000006', 'Clínica Aud A'),
  ('bbbbbbbb-0000-4000-8000-000000000006', 'Clínica Aud B');

insert into public.usuario (id, clinica_id, nombre_usuario, nombre, activo, es_propietaria) values
  ('a1000000-0000-4000-8000-000000000006', 'aaaaaaaa-0000-4000-8000-000000000006', 'aud.a1', 'Propietaria A', true, true),
  ('a3000000-0000-4000-8000-000000000006', 'aaaaaaaa-0000-4000-8000-000000000006', 'aud.a3', 'Desactivada A', false, false),
  ('b1000000-0000-4000-8000-000000000006', 'bbbbbbbb-0000-4000-8000-000000000006', 'aud.b1', 'Propietaria B', true, true);

-- Paciente de B creado desde el panel (sin sesión de la app)
insert into public.paciente (id, clinica_id, nombres, apellidos, tipo_documento, fecha_nacimiento, celular) values
  ('9b000000-0000-4000-8000-000000000006', 'bbbbbbbb-0000-4000-8000-000000000006', 'Paciente', 'De B', 'sin_documento', '1990-01-01', '0990000402');

select results_eq(
  $$select accion::text, usuario_id from public.auditoria where paciente_id = '9b000000-0000-4000-8000-000000000006'$$,
  $$values ('crear', null::uuid)$$,
  'lo hecho desde el panel de Supabase también queda, sin usuaria'
);

-- Usuaria activa de A ---------------------------------------------------------------------------
-- El paciente se registra con su sesión antes de cambiar de rol, solo para fijar su id en la prueba
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000006","role":"authenticated"}';
insert into public.paciente (id, nombres, apellidos, tipo_documento, fecha_nacimiento, celular)
values ('9a000000-0000-4000-8000-000000000006', 'Paciente', 'De A', 'sin_documento', '1990-01-01', '0990000401');
set local role authenticated;

select results_eq(
  $$select accion::text, tabla, usuario_id, clinica_id from public.auditoria
    where paciente_id = '9a000000-0000-4000-8000-000000000006'$$,
  $$values ('crear', 'paciente', 'a1000000-0000-4000-8000-000000000006'::uuid, 'aaaaaaaa-0000-4000-8000-000000000006'::uuid)$$,
  'registrar un paciente deja quién lo creó'
);

update public.paciente set celular = '0990000499' where id = '9a000000-0000-4000-8000-000000000006';
select results_eq(
  $$select detalle -> 'celular' ->> 'antes', detalle -> 'celular' ->> 'despues', detalle ? 'actualizado_en'
    from public.auditoria where paciente_id = '9a000000-0000-4000-8000-000000000006' and accion = 'editar'$$,
  $$values ('0990000401', '0990000499', false)$$,
  'editar deja el campo con su valor anterior y el nuevo (sin la autoría, que cambia sola)'
);

update public.paciente set celular = '0990000499' where id = '9a000000-0000-4000-8000-000000000006';
select is(
  (select count(*)::int from public.auditoria where paciente_id = '9a000000-0000-4000-8000-000000000006' and accion = 'editar'),
  1,
  'guardar sin cambios no deja rastro'
);

insert into public.historia_clinica (paciente_id, motivo_consulta)
values ('9a000000-0000-4000-8000-000000000006', 'Control');
update public.historia_clinica set alergias = true, alergias_detalle = 'Látex'
where paciente_id = '9a000000-0000-4000-8000-000000000006';
select results_eq(
  $$select accion::text, (select array_agg(k order by k) from jsonb_object_keys(coalesce(detalle, '{}')) k)
    from public.auditoria where tabla = 'historia_clinica' and paciente_id = '9a000000-0000-4000-8000-000000000006'
    order by id$$,
  $$values ('crear', null::text[]), ('editar', array['alergias', 'alergias_detalle'])$$,
  'la historia deja su creación y qué campos cambiaron'
);

insert into public.odontograma_registro (id, paciente_id, diente, simbolo, estado)
values ('0a000000-0000-4000-8000-000000000006', '9a000000-0000-4000-8000-000000000006', 16, 'corona', 'por_hacer');
insert into public.odontograma_registro (paciente_id, diente, anula_a)
values ('9a000000-0000-4000-8000-000000000006', 16, '0a000000-0000-4000-8000-000000000006');
select results_eq(
  $$select accion::text, detalle ->> 'diente', detalle ->> 'simbolo' from public.auditoria
    where tabla = 'odontograma_registro' and paciente_id = '9a000000-0000-4000-8000-000000000006' order by id$$,
  $$values ('marcar', '16', 'corona'), ('anular', '16', null)$$,
  'cada marca y cada anulación del odontograma quedan'
);

insert into storage.objects (bucket_id, name)
values ('firma', 'aaaaaaaa-0000-4000-8000-000000000006/9a000000-0000-4000-8000-000000000006/f.png');
insert into public.firma (paciente_id, tipo, ruta)
values ('9a000000-0000-4000-8000-000000000006', 'declaracion',
        'aaaaaaaa-0000-4000-8000-000000000006/9a000000-0000-4000-8000-000000000006/f.png');
select results_eq(
  $$select accion::text, detalle ->> 'tipo' from public.auditoria where tabla = 'firma'
    and paciente_id = '9a000000-0000-4000-8000-000000000006'$$,
  $$values ('firmar', 'declaracion')$$,
  'la firma queda'
);

select lives_ok(
  $$select public.registrar_apertura('9a000000-0000-4000-8000-000000000006')$$,
  'registra que abrió la ficha'
);
select lives_ok(
  $$select public.registrar_apertura('9a000000-0000-4000-8000-000000000006')$$,
  'volver a abrirla enseguida no falla'
);
select is(
  (select count(*)::int from public.auditoria where accion = 'abrir' and paciente_id = '9a000000-0000-4000-8000-000000000006'),
  1,
  'pero no repite el registro dentro de 10 minutos'
);
select throws_ok(
  $$select public.registrar_apertura('9b000000-0000-4000-8000-000000000006')$$,
  '42501', null, 'no registra aperturas de pacientes de otra clínica'
);

select is_empty(
  $$select id from public.auditoria where clinica_id = 'bbbbbbbb-0000-4000-8000-000000000006'$$,
  'no ve el registro de otra clínica'
);
select throws_ok(
  $$insert into public.auditoria (clinica_id, tabla, accion) values ('aaaaaaaa-0000-4000-8000-000000000006', 'paciente', 'abrir')$$,
  '42501', null, 'desde la app no se escribe el registro a mano'
);
select throws_ok(
  $$update public.auditoria set accion = 'crear'$$,
  '42501', null, 'desde la app no se edita el registro'
);
select throws_ok(
  $$delete from public.auditoria$$,
  '42501', null, 'desde la app no se borra el registro'
);

-- Usuaria desactivada y sin sesión --------------------------------------------------------------
set local request.jwt.claims = '{"sub":"a3000000-0000-4000-8000-000000000006","role":"authenticated"}';
select is_empty('select id from public.auditoria', 'una usuaria desactivada no ve el registro');
select throws_ok(
  $$select public.registrar_apertura('9a000000-0000-4000-8000-000000000006')$$,
  '42501', null, 'una usuaria desactivada no registra aperturas'
);

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select id from public.auditoria', '42501', null, 'sin sesión no se lee el registro');
select throws_ok(
  $$select public.registrar_apertura('9a000000-0000-4000-8000-000000000006')$$,
  '42501', null, 'sin sesión no se registran aperturas'
);

-- Con el rol con más privilegios: ni siquiera desde el panel de Supabase -------------------------
reset role;
select throws_ok($$update public.auditoria set accion = 'crear'$$, 'P0001', null, 'nadie edita el registro');
select throws_ok($$delete from public.auditoria$$, 'P0001', null, 'nadie borra el registro');
select throws_ok($$truncate public.auditoria$$, 'P0001', null, 'nadie vacía el registro');

select * from finish();
rollback;
