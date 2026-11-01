-- Usuarias (bloque 4): desde la app nadie escribe en `usuario`; solo service_role (la Edge Function)
-- crea, restablece, desactiva y renombra, con su rastro en la auditoría. Con una contraseña temporal
-- no se ve ningún dato. Se deshace.
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

insert into auth.users (id, email) values
  ('a1000000-0000-4000-8000-000000000007', 'a1@usu.invalid'),
  ('a2000000-0000-4000-8000-000000000007', 'a2@usu.invalid'),
  ('a3000000-0000-4000-8000-000000000007', 'a3@usu.invalid'),
  ('a4000000-0000-4000-8000-000000000007', 'a4@usu.invalid'),
  ('a5000000-0000-4000-8000-000000000007', 'a5@usu.invalid'),
  ('b1000000-0000-4000-8000-000000000007', 'b1@usu.invalid');

insert into public.clinica (id, nombre_comercial) values
  ('aaaaaaaa-0000-4000-8000-000000000007', 'Clínica Usu A'),
  ('bbbbbbbb-0000-4000-8000-000000000007', 'Clínica Usu B');

insert into public.usuario (id, clinica_id, nombre_usuario, nombre, activo, es_propietaria) values
  ('a1000000-0000-4000-8000-000000000007', 'aaaaaaaa-0000-4000-8000-000000000007', 'usu.a1', 'Propietaria A', true, true),
  ('a2000000-0000-4000-8000-000000000007', 'aaaaaaaa-0000-4000-8000-000000000007', 'usu.a2', 'Suplente A', true, false),
  ('a3000000-0000-4000-8000-000000000007', 'aaaaaaaa-0000-4000-8000-000000000007', 'usu.a3', 'Desactivada A', false, false),
  ('b1000000-0000-4000-8000-000000000007', 'bbbbbbbb-0000-4000-8000-000000000007', 'usu.b1', 'Propietaria B', true, true);

insert into public.paciente (clinica_id, nombres, apellidos, tipo_documento, fecha_nacimiento, celular) values
  ('aaaaaaaa-0000-4000-8000-000000000007', 'Paciente', 'Usu A', 'sin_documento', '1990-01-01', '0990000701');

-- Desde la app -----------------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000007","role":"authenticated"}';

select throws_ok(
  $$update public.usuario set nombre = 'Cambiada' where id = 'a2000000-0000-4000-8000-000000000007'$$,
  '42501', null,
  'desde la app nadie edita usuarias (ni la propietaria)'
);
select throws_ok(
  $$insert into public.usuario (id, clinica_id, nombre_usuario, nombre)
    values ('a4000000-0000-4000-8000-000000000007', 'aaaaaaaa-0000-4000-8000-000000000007', 'usu.a4', 'Intrusa')$$,
  '42501', null,
  'desde la app nadie crea usuarias'
);
select throws_ok(
  $$select public.usuaria_crear('a1000000-0000-4000-8000-000000000007', 'a4000000-0000-4000-8000-000000000007', 'usu.a4', 'Intrusa')$$,
  '42501', null,
  'las funciones de usuarias no se pueden llamar con la sesión de la app'
);
select throws_ok(
  $$select public.usuaria_cambiar_estado('a1000000-0000-4000-8000-000000000007', 'a2000000-0000-4000-8000-000000000007', false)$$,
  '42501', null,
  'ni desactivar con la sesión de la app'
);

-- La desactivada solo ve su propia fila (para que el ingreso sepa decirle que está desactivada)
set local request.jwt.claims = '{"sub":"a3000000-0000-4000-8000-000000000007","role":"authenticated"}';
select results_eq(
  'select id, activo from public.usuario',
  $$values ('a3000000-0000-4000-8000-000000000007'::uuid, false)$$,
  'una usuaria desactivada ve solo su propia fila'
);
select is_empty('select id from public.paciente', 'y ningún paciente');

-- Como la Edge Function (service_role) -----------------------------------------------------------
reset role;
set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';

select lives_ok(
  $$select public.usuaria_crear('a2000000-0000-4000-8000-000000000007', 'a4000000-0000-4000-8000-000000000007', 'usu.a4', '  Nueva A  ')$$,
  'una usuaria activa crea otra'
);
select results_eq(
  $$select clinica_id, nombre, activo, es_propietaria, debe_cambiar_contrasena from public.usuario
    where id = 'a4000000-0000-4000-8000-000000000007'$$,
  $$values ('aaaaaaaa-0000-4000-8000-000000000007'::uuid, 'Nueva A', true, false, true)$$,
  'la nueva queda en la clínica de quien la creó, con contraseña temporal'
);
select results_eq(
  $$select usuario_id, accion::text, detalle ->> 'nombre', paciente_id from public.auditoria
    where tabla = 'usuario' and registro_id = 'a4000000-0000-4000-8000-000000000007'$$,
  $$values ('a2000000-0000-4000-8000-000000000007'::uuid, 'crear', 'Nueva A', null::uuid)$$,
  'crear queda en la auditoría con quien la creó'
);
select throws_ok(
  $$select public.usuaria_crear('a1000000-0000-4000-8000-000000000007', 'a5000000-0000-4000-8000-000000000007', 'usu.a4', 'Repetida')$$,
  '23505', null,
  'el nombre de usuario no se repite'
);
select throws_ok(
  $$select public.usuaria_crear('a3000000-0000-4000-8000-000000000007', 'a5000000-0000-4000-8000-000000000007', 'usu.a5', 'Otra')$$,
  '42501', null,
  'una usuaria desactivada no crea usuarias'
);
select throws_ok(
  $$select public.usuaria_crear('a4000000-0000-4000-8000-000000000007', 'a5000000-0000-4000-8000-000000000007', 'usu.a5', 'Otra')$$,
  '42501', null,
  'con la contraseña temporal tampoco'
);

-- Con contraseña temporal no ve nada, solo su fila ---------------------------------------------
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a4000000-0000-4000-8000-000000000007","role":"authenticated"}';
select is_empty('select id from public.paciente', 'con la contraseña temporal no ve pacientes');
select is_empty('select id from public.clinica', 'ni la clínica');
select results_eq(
  'select id from public.usuario',
  $$values ('a4000000-0000-4000-8000-000000000007'::uuid)$$,
  'solo su propia fila'
);

reset role;
set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';
select lives_ok(
  $$select public.usuaria_contrasena_cambiada('a4000000-0000-4000-8000-000000000007')$$,
  'al cambiar su contraseña'
);
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a4000000-0000-4000-8000-000000000007","role":"authenticated"}';
select is((select count(*)::int from public.paciente), 1, 'vuelve a ver los pacientes de su clínica');

-- Restablecer, desactivar y renombrar ----------------------------------------------------------
reset role;
set local role service_role;
set local request.jwt.claims = '{"role":"service_role"}';

select lives_ok(
  $$select public.usuaria_restablecer('a1000000-0000-4000-8000-000000000007', 'a2000000-0000-4000-8000-000000000007')$$,
  'restablecer la contraseña de otra'
);
select is(
  (select debe_cambiar_contrasena from public.usuario where id = 'a2000000-0000-4000-8000-000000000007'),
  true,
  'la deja con contraseña temporal'
);
select throws_ok(
  $$select public.usuaria_restablecer('a1000000-0000-4000-8000-000000000007', 'a1000000-0000-4000-8000-000000000007')$$,
  'LU001', null,
  'la propia contraseña no se restablece aquí'
);
select throws_ok(
  $$select public.usuaria_restablecer('a1000000-0000-4000-8000-000000000007', 'b1000000-0000-4000-8000-000000000007')$$,
  'P0002', null,
  'ni la de una usuaria de otra clínica'
);
select throws_ok(
  $$select public.usuaria_cambiar_estado('a4000000-0000-4000-8000-000000000007', 'a1000000-0000-4000-8000-000000000007', false)$$,
  'LU002', null,
  'nadie desactiva a la propietaria'
);
select throws_ok(
  $$select public.usuaria_cambiar_estado('a4000000-0000-4000-8000-000000000007', 'a4000000-0000-4000-8000-000000000007', false)$$,
  'LU001', null,
  'nadie se desactiva a sí misma'
);
select lives_ok(
  $$select public.usuaria_cambiar_estado('a1000000-0000-4000-8000-000000000007', 'a4000000-0000-4000-8000-000000000007', false)$$,
  'desactivar a otra'
);
select lives_ok(
  $$select public.usuaria_cambiar_estado('a1000000-0000-4000-8000-000000000007', 'a3000000-0000-4000-8000-000000000007', true)$$,
  'y reactivar'
);
select lives_ok(
  $$select public.usuaria_renombrar('a1000000-0000-4000-8000-000000000007', 'Od. Propietaria A')$$,
  'cada una cambia su nombre'
);

select results_eq(
  $$select usuario_id, registro_id, accion::text, detalle from public.auditoria
    where tabla = 'usuario' and accion <> 'crear' order by id$$,
  $$values
    ('a4000000-0000-4000-8000-000000000007'::uuid, 'a4000000-0000-4000-8000-000000000007'::uuid, 'cambiar_contrasena', '{"nombre": "Nueva A"}'::jsonb),
    ('a1000000-0000-4000-8000-000000000007'::uuid, 'a2000000-0000-4000-8000-000000000007'::uuid, 'restablecer', '{"nombre": "Suplente A"}'::jsonb),
    ('a1000000-0000-4000-8000-000000000007'::uuid, 'a4000000-0000-4000-8000-000000000007'::uuid, 'desactivar', '{"nombre": "Nueva A"}'::jsonb),
    ('a1000000-0000-4000-8000-000000000007'::uuid, 'a3000000-0000-4000-8000-000000000007'::uuid, 'reactivar', '{"nombre": "Desactivada A"}'::jsonb),
    ('a1000000-0000-4000-8000-000000000007'::uuid, 'a1000000-0000-4000-8000-000000000007'::uuid, 'editar',
     '{"nombre": {"antes": "Propietaria A", "despues": "Od. Propietaria A"}}'::jsonb)$$,
  'cada cambio queda en la auditoría con quien lo hizo y a quién'
);

select * from finish();
rollback;
