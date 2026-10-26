-- T7 · Historia clínica y firma de la declaración (RF-26, RF-27, RF-29, RF-30, RF-31).
-- Campos, orden y palabras del Word (D-015). La historia se edita pero no se borra; la firma es
-- solo inserción y guarda lo que el paciente firmó (D-013, D-052).

create type public.enfermedad_periodontal as enum ('leve', 'moderada', 'severa');
-- T8 agrega 'evolucion'
create type public.firma_tipo as enum ('declaracion');

create table public.historia_clinica (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null default app.clinica_actual() references public.clinica (id) on delete restrict,
  paciente_id uuid not null unique references public.paciente (id) on delete restrict,
  -- "SANTA ROSA, dd/mm/aaaa": el día en que se abrió la historia, en hora de Ecuador
  fecha_apertura date not null default (now() at time zone 'America/Guayaquil')::date,

  motivo_consulta text,
  enfermedad_actual text,
  -- Una sola línea libre, como en el Word
  signos_vitales text,

  -- Antecedentes personales: null = sin responder (no es lo mismo que "No")
  hipertension boolean,
  diabetes boolean,
  epilepsia boolean,
  hepatitis boolean,
  trastornos_gastrointestinales boolean,
  problemas_cicatrizacion boolean,
  vih_sida boolean,
  embarazada boolean,
  tratamiento_medico boolean,
  tratamiento_medico_detalle text,
  enfermedad_importante boolean,
  enfermedad_importante_detalle text,
  alergias boolean,
  alergias_detalle text,
  enfermedades_cardiacas boolean,
  enfermedades_cardiacas_detalle text,
  antecedentes_familiares text,

  -- Examen del sistema estomatognático: una nota corta por elemento
  labios text,
  mejillas text,
  maxilar_superior text,
  maxilar_inferior text,
  lengua text,
  paladar text,
  piso text,
  carrillos text,
  glandulas_salivales text,
  atm text,
  ganglios text,
  examen_observaciones text,

  -- Indicadores
  placa smallint check (placa between 0 and 3),
  calculo smallint check (calculo between 0 and 3),
  gingivitis smallint check (gingivitis between 0 and 1),
  enfermedad_periodontal public.enfermedad_periodontal,
  mala_oclusion text,
  fluorosis text,
  total_dientes smallint check (total_dientes between 0 and 52),

  creado_en timestamptz not null default now(),
  creado_por uuid default auth.uid() references public.usuario (id),
  actualizado_en timestamptz,
  actualizado_por uuid references public.usuario (id),

  -- "Especifique" solo cuando la respuesta es Sí
  constraint historia_tratamiento_detalle check (tratamiento_medico is true or tratamiento_medico_detalle is null),
  constraint historia_enfermedad_detalle check (enfermedad_importante is true or enfermedad_importante_detalle is null),
  constraint historia_alergias_detalle check (alergias is true or alergias_detalle is null),
  constraint historia_cardiacas_detalle check (enfermedades_cardiacas is true or enfermedades_cardiacas_detalle is null)
);

alter table public.historia_clinica enable row level security;
revoke all on public.historia_clinica from anon;
revoke insert, update, delete on public.historia_clinica from authenticated;

-- Lo que se escribe desde la app; clínica, fecha de apertura y autoría las pone la base.
grant insert (
  paciente_id, motivo_consulta, enfermedad_actual, signos_vitales,
  hipertension, diabetes, epilepsia, hepatitis, trastornos_gastrointestinales, problemas_cicatrizacion,
  vih_sida, embarazada, tratamiento_medico, tratamiento_medico_detalle, enfermedad_importante,
  enfermedad_importante_detalle, alergias, alergias_detalle, enfermedades_cardiacas,
  enfermedades_cardiacas_detalle, antecedentes_familiares,
  labios, mejillas, maxilar_superior, maxilar_inferior, lengua, paladar, piso, carrillos,
  glandulas_salivales, atm, ganglios, examen_observaciones,
  placa, calculo, gingivitis, enfermedad_periodontal, mala_oclusion, fluorosis, total_dientes
) on public.historia_clinica to authenticated;
grant update (
  motivo_consulta, enfermedad_actual, signos_vitales,
  hipertension, diabetes, epilepsia, hepatitis, trastornos_gastrointestinales, problemas_cicatrizacion,
  vih_sida, embarazada, tratamiento_medico, tratamiento_medico_detalle, enfermedad_importante,
  enfermedad_importante_detalle, alergias, alergias_detalle, enfermedades_cardiacas,
  enfermedades_cardiacas_detalle, antecedentes_familiares,
  labios, mejillas, maxilar_superior, maxilar_inferior, lengua, paladar, piso, carrillos,
  glandulas_salivales, atm, ganglios, examen_observaciones,
  placa, calculo, gingivitis, enfermedad_periodontal, mala_oclusion, fluorosis, total_dientes
) on public.historia_clinica to authenticated;

create policy historia_select on public.historia_clinica
  for select to authenticated
  using (clinica_id = (select app.clinica_actual()));

-- Solo pacientes de la propia clínica (la subconsulta también pasa por la RLS de paciente)
create policy historia_insert on public.historia_clinica
  for insert to authenticated
  with check (
    clinica_id = (select app.clinica_actual())
    and exists (select 1 from public.paciente p where p.id = paciente_id)
  );

create policy historia_update on public.historia_clinica
  for update to authenticated
  using (clinica_id = (select app.clinica_actual()))
  with check (clinica_id = (select app.clinica_actual()));

-- Sin borrado y con autoría de cambios. Paciente, clínica y fecha de apertura no cambian.
create function app.proteger_historia()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'La historia clínica no se borra.';
  end if;
  if tg_op = 'UPDATE' then
    new.paciente_id := old.paciente_id;
    new.clinica_id := old.clinica_id;
    new.fecha_apertura := old.fecha_apertura;
    new.creado_en := old.creado_en;
    new.creado_por := old.creado_por;
    new.actualizado_en := now();
    new.actualizado_por := auth.uid();
  end if;
  return new;
end;
$$;

create trigger historia_proteger
  before insert or update or delete on public.historia_clinica
  for each row execute function app.proteger_historia();

-- Los antecedentes de una historia tal como los firma el paciente (claves = columnas). La pantalla
-- compara esta foto con los antecedentes actuales para pedir una firma nueva (D-052).
create function app.antecedentes_de(h public.historia_clinica)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'hipertension', h.hipertension,
    'diabetes', h.diabetes,
    'epilepsia', h.epilepsia,
    'hepatitis', h.hepatitis,
    'trastornos_gastrointestinales', h.trastornos_gastrointestinales,
    'problemas_cicatrizacion', h.problemas_cicatrizacion,
    'vih_sida', h.vih_sida,
    'embarazada', h.embarazada,
    'tratamiento_medico', h.tratamiento_medico,
    'tratamiento_medico_detalle', h.tratamiento_medico_detalle,
    'enfermedad_importante', h.enfermedad_importante,
    'enfermedad_importante_detalle', h.enfermedad_importante_detalle,
    'alergias', h.alergias,
    'alergias_detalle', h.alergias_detalle,
    'enfermedades_cardiacas', h.enfermedades_cardiacas,
    'enfermedades_cardiacas_detalle', h.enfermedades_cardiacas_detalle,
    'antecedentes_familiares', h.antecedentes_familiares
  )
$$;

-- Firmas del paciente (D-013). Solo inserción: una firma no se cambia ni se borra. La imagen va en
-- el bucket privado `firma`, en la carpeta clinica_id/paciente_id/.
create table public.firma (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null default app.clinica_actual() references public.clinica (id) on delete restrict,
  paciente_id uuid not null references public.paciente (id) on delete restrict,
  tipo public.firma_tipo not null,
  ruta text not null unique,
  -- Declaración: los antecedentes que el paciente firmó (los copia la base, no la pantalla)
  antecedentes jsonb,
  firmado_en timestamptz not null default now(),
  registrado_por uuid default auth.uid() references public.usuario (id),
  constraint firma_ruta_del_paciente check (
    ruta like clinica_id::text || '/' || paciente_id::text || '/%'
  )
);

create index firma_paciente_idx on public.firma (paciente_id, tipo, firmado_en);

alter table public.firma enable row level security;
revoke all on public.firma from anon;
revoke insert, update, delete on public.firma from authenticated;
-- El id lo genera la app: así la ruta del archivo y la firma comparten el mismo id.
grant insert (id, paciente_id, tipo, ruta) on public.firma to authenticated;

create policy firma_select on public.firma
  for select to authenticated
  using (clinica_id = (select app.clinica_actual()));

create policy firma_insert on public.firma
  for insert to authenticated
  with check (
    clinica_id = (select app.clinica_actual())
    and exists (select 1 from public.paciente p where p.id = paciente_id)
  );

-- Sin UPDATE ni DELETE para nadie. La imagen ya tiene que estar subida y la declaración copia
-- los antecedentes vigentes de la historia.
create function app.proteger_firma()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  h public.historia_clinica;
begin
  if tg_op <> 'INSERT' then
    raise exception 'Una firma no se edita ni se borra.';
  end if;
  if not exists (select 1 from storage.objects o where o.bucket_id = 'firma' and o.name = new.ruta) then
    raise exception 'Falta la imagen de la firma.';
  end if;
  if new.tipo = 'declaracion' then
    select * into h from public.historia_clinica where paciente_id = new.paciente_id;
    if not found then
      raise exception 'Primero hay que guardar la historia clínica.';
    end if;
    new.antecedentes := app.antecedentes_de(h);
  end if;
  return new;
end;
$$;

create trigger firma_proteger
  before insert or update or delete on public.firma
  for each row execute function app.proteger_firma();

-- Imágenes de las firmas: bucket privado aparte del de la clínica, porque aquí nada se sobrescribe
-- ni se borra (sin políticas de UPDATE ni DELETE).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('firma', 'firma', false, 524288, array['image/png']);

create policy firma_archivos_select on storage.objects
  for select to authenticated
  using (bucket_id = 'firma' and (storage.foldername(name))[1] = (select app.clinica_actual())::text);

create policy firma_archivos_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'firma' and (storage.foldername(name))[1] = (select app.clinica_actual())::text);
