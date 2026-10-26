-- Historia clínica y firma: RLS, rangos, sin borrado, firma solo inserción con la foto de los
-- antecedentes (RF-26 a RF-31, D-013, D-052). Se deshace al final.
begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

insert into auth.users (id, email) values
  ('a1000000-0000-4000-8000-000000000005', 'a1@his.invalid'),
  ('a3000000-0000-4000-8000-000000000005', 'a3@his.invalid'),
  ('b1000000-0000-4000-8000-000000000005', 'b1@his.invalid');

insert into public.clinica (id, nombre_comercial) values
  ('aaaaaaaa-0000-4000-8000-000000000005', 'Clínica His A'),
  ('bbbbbbbb-0000-4000-8000-000000000005', 'Clínica His B');

insert into public.usuario (id, clinica_id, nombre_usuario, nombre, activo, es_propietaria) values
  ('a1000000-0000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000005', 'his.a1', 'Propietaria A', true, true),
  ('a3000000-0000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000005', 'his.a3', 'Desactivada A', false, false),
  ('b1000000-0000-4000-8000-000000000005', 'bbbbbbbb-0000-4000-8000-000000000005', 'his.b1', 'Propietaria B', true, true);

insert into public.paciente (id, clinica_id, nombres, apellidos, tipo_documento, fecha_nacimiento, celular) values
  ('9a000000-0000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000005', 'Paciente', 'De A', 'sin_documento', '1990-01-01', '0990000301'),
  ('9c000000-0000-4000-8000-000000000005', 'aaaaaaaa-0000-4000-8000-000000000005', 'Paciente', 'Sin historia', 'sin_documento', '1990-01-01', '0990000303'),
  ('9b000000-0000-4000-8000-000000000005', 'bbbbbbbb-0000-4000-8000-000000000005', 'Paciente', 'De B', 'sin_documento', '1990-01-01', '0990000302');

insert into public.historia_clinica (clinica_id, paciente_id, motivo_consulta) values
  ('bbbbbbbb-0000-4000-8000-000000000005', '9b000000-0000-4000-8000-000000000005', 'Historia de B');

insert into storage.objects (bucket_id, name) values
  ('firma', 'bbbbbbbb-0000-4000-8000-000000000005/9b000000-0000-4000-8000-000000000005/f.png');

-- Usuaria activa de A ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000005","role":"authenticated"}';

select results_eq(
  $$insert into public.historia_clinica (paciente_id, motivo_consulta, hipertension, alergias, alergias_detalle, placa)
    values ('9a000000-0000-4000-8000-000000000005', 'Dolor en molar', false, true, 'Penicilina', 2)
    returning clinica_id, creado_por, fecha_apertura = (now() at time zone 'America/Guayaquil')::date$$,
  $$values ('aaaaaaaa-0000-4000-8000-000000000005'::uuid, 'a1000000-0000-4000-8000-000000000005'::uuid, true)$$,
  'abre la historia: la clínica, la autora y la fecha de apertura las pone la base'
);
select is(
  (select diabetes from public.historia_clinica where paciente_id = '9a000000-0000-4000-8000-000000000005'),
  null,
  'un antecedente sin responder queda vacío, no como "No"'
);
select throws_ok(
  $$insert into public.historia_clinica (paciente_id) values ('9a000000-0000-4000-8000-000000000005')$$,
  '23505', null, 'una sola historia por paciente'
);
select throws_ok(
  $$update public.historia_clinica set placa = 4 where paciente_id = '9a000000-0000-4000-8000-000000000005'$$,
  '23514', null, 'la placa va de 0 a 3'
);
select throws_ok(
  $$update public.historia_clinica set gingivitis = 2 where paciente_id = '9a000000-0000-4000-8000-000000000005'$$,
  '23514', null, 'la gingivitis va de 0 a 1'
);
select throws_ok(
  $$update public.historia_clinica set total_dientes = 53 where paciente_id = '9a000000-0000-4000-8000-000000000005'$$,
  '23514', null, 'el total de dientes no pasa de 52'
);
select throws_ok(
  $$update public.historia_clinica set hipertension = false, diabetes = false, alergias = false
    where paciente_id = '9a000000-0000-4000-8000-000000000005'$$,
  '23514', null, '"Especifique" solo cuando la respuesta es Sí'
);
select results_eq(
  $$update public.historia_clinica set enfermedad_periodontal = 'leve'
    where paciente_id = '9a000000-0000-4000-8000-000000000005'
    returning enfermedad_periodontal::text, actualizado_por$$,
  $$values ('leve', 'a1000000-0000-4000-8000-000000000005'::uuid)$$,
  'edita la historia: queda quién la editó'
);
select throws_ok(
  $$update public.historia_clinica set fecha_apertura = '2020-01-01' where paciente_id = '9a000000-0000-4000-8000-000000000005'$$,
  '42501', null, 'la fecha de apertura no se cambia desde la app'
);
select throws_ok(
  $$delete from public.historia_clinica where paciente_id = '9a000000-0000-4000-8000-000000000005'$$,
  '42501', null, 'desde la app no se borra una historia (sin permiso de DELETE)'
);
select is_empty(
  $$select id from public.historia_clinica where paciente_id = '9b000000-0000-4000-8000-000000000005'$$,
  'no ve la historia de un paciente de otra clínica'
);
select throws_ok(
  $$insert into public.historia_clinica (paciente_id) values ('9b000000-0000-4000-8000-000000000005')$$,
  '42501', null, 'no abre la historia de un paciente de otra clínica'
);
select is_empty(
  $$update public.historia_clinica set motivo_consulta = 'x' where paciente_id = '9b000000-0000-4000-8000-000000000005' returning id$$,
  'no edita la historia de otra clínica'
);

-- Firma de la declaración -----------------------------------------------------------------------
select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('firma', 'aaaaaaaa-0000-4000-8000-000000000005/9a000000-0000-4000-8000-000000000005/f1.png')$$,
  'sube la imagen de la firma a la carpeta de su clínica'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('firma', 'bbbbbbbb-0000-4000-8000-000000000005/9b000000-0000-4000-8000-000000000005/f2.png')$$,
  '42501', null, 'no sube firmas a la carpeta de otra clínica'
);
select is_empty(
  $$select name from storage.objects where bucket_id = 'firma' and name like 'bbbbbbbb%'$$,
  'no ve firmas de otra clínica'
);
select is_empty(
  $$update storage.objects set name = name || '.x' where bucket_id = 'firma' returning name$$,
  'una imagen de firma no se sobrescribe ni se renombra'
);

select throws_ok(
  $$insert into public.firma (paciente_id, tipo, ruta, antecedentes)
    values ('9a000000-0000-4000-8000-000000000005', 'declaracion',
            'aaaaaaaa-0000-4000-8000-000000000005/9a000000-0000-4000-8000-000000000005/f1.png', '{"falso": true}')$$,
  '42501', null, 'la pantalla no puede mandar los antecedentes firmados'
);
select results_eq(
  $$insert into public.firma (id, paciente_id, tipo, ruta)
    values ('f1000000-0000-4000-8000-000000000005', '9a000000-0000-4000-8000-000000000005', 'declaracion',
            'aaaaaaaa-0000-4000-8000-000000000005/9a000000-0000-4000-8000-000000000005/f1.png')
    returning registrado_por, antecedentes ->> 'alergias_detalle'$$,
  $$values ('a1000000-0000-4000-8000-000000000005'::uuid, 'Penicilina')$$,
  'firma la declaración: la base copia los antecedentes vigentes'
);
select ok(
  (select f.antecedentes = app.antecedentes_de(h)
   from public.firma f join public.historia_clinica h using (paciente_id)
   where f.id = 'f1000000-0000-4000-8000-000000000005'),
  'recién firmada, la foto coincide con los antecedentes de la historia'
);
update public.historia_clinica set diabetes = true where paciente_id = '9a000000-0000-4000-8000-000000000005';
select ok(
  (select f.antecedentes <> app.antecedentes_de(h)
   from public.firma f join public.historia_clinica h using (paciente_id)
   where f.id = 'f1000000-0000-4000-8000-000000000005'),
  'si cambia un antecedente, la firma ya no coincide: hay que firmar de nuevo (D-052)'
);
select throws_ok(
  $$insert into public.firma (paciente_id, tipo, ruta)
    values ('9a000000-0000-4000-8000-000000000005', 'declaracion',
            'aaaaaaaa-0000-4000-8000-000000000005/9a000000-0000-4000-8000-000000000005/no-existe.png')$$,
  'P0001', 'Falta la imagen de la firma.', 'no hay firma sin su imagen'
);
-- La imagen existe, pero en la carpeta de otro paciente
insert into storage.objects (bucket_id, name)
  values ('firma', 'aaaaaaaa-0000-4000-8000-000000000005/9c000000-0000-4000-8000-000000000005/f1.png');
select throws_ok(
  $$insert into public.firma (paciente_id, tipo, ruta)
    values ('9a000000-0000-4000-8000-000000000005', 'declaracion',
            'aaaaaaaa-0000-4000-8000-000000000005/9c000000-0000-4000-8000-000000000005/f1.png')$$,
  '23514', null, 'la imagen va en la carpeta del mismo paciente'
);
select throws_ok(
  $$update public.firma set ruta = ruta where id = 'f1000000-0000-4000-8000-000000000005'$$,
  '42501', null, 'desde la app no se edita una firma (sin permiso de UPDATE)'
);
select is(
  (select count(*)::int from public.firma where paciente_id = '9b000000-0000-4000-8000-000000000005'),
  0,
  'no ve firmas de pacientes de otra clínica'
);

-- Usuaria desactivada y sin sesión --------------------------------------------------------------
set local request.jwt.claims = '{"sub":"a3000000-0000-4000-8000-000000000005","role":"authenticated"}';
select is_empty('select id from public.historia_clinica', 'una usuaria desactivada no ve historias');
select is_empty('select id from public.firma', 'una usuaria desactivada no ve firmas');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select id from public.historia_clinica', '42501', null, 'sin sesión no se lee la historia');

-- Con el rol con más privilegios: ni siquiera desde el panel de Supabase -------------------------
reset role;
select throws_ok(
  $$delete from public.firma where id = 'f1000000-0000-4000-8000-000000000005'$$,
  'P0001', null, 'nadie borra una firma'
);
select throws_ok(
  $$delete from public.historia_clinica where paciente_id = '9a000000-0000-4000-8000-000000000005'$$,
  'P0001', null, 'nadie borra una historia clínica'
);

select * from finish();
rollback;
