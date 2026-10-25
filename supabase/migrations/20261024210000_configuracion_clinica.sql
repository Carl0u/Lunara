-- T4 · Configuración de la clínica, horario de atención y servicios (RF-04, RF-15, D-030, D-034).

-- Las horas del horario y de la pausa caen en turnos de 30 minutos (D-030).
create function app.es_media_hora(t time)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select t is null or (extract(minute from t) in (0, 30) and extract(second from t) = 0)
$$;

-- Clínica: datos, encabezado de la historia (PDF), logo y pausa de almuerzo -------------------

alter table public.clinica
  add column direccion text,
  add column ciudad text,
  add column telefono text,
  add column encabezado_linea_1 text,
  add column encabezado_linea_2 text,
  add column logo_ruta text,
  add column pausa_inicio time,
  add column pausa_fin time,
  add constraint clinica_logo_en_su_carpeta check (logo_ruta like id::text || '/%'),
  add constraint clinica_pausa_completa check ((pausa_inicio is null) = (pausa_fin is null)),
  add constraint clinica_pausa_orden check (pausa_inicio < pausa_fin),
  add constraint clinica_pausa_turnos check (app.es_media_hora(pausa_inicio) and app.es_media_hora(pausa_fin));

-- Solo se editan los campos de configuración (no id ni creado_en).
revoke update on public.clinica from authenticated;
grant update (
  nombre_comercial, direccion, ciudad, telefono, encabezado_linea_1, encabezado_linea_2,
  logo_ruta, pausa_inicio, pausa_fin
) on public.clinica to authenticated;

create policy clinica_update on public.clinica
  for update to authenticated
  using (id = (select app.clinica_actual()))
  with check (id = (select app.clinica_actual()));

-- Horario de atención semanal -----------------------------------------------------------------
-- Un día sin fila es un día que no se atiende. La pausa de almuerzo es la misma para todos.

create table public.horario_atencion (
  clinica_id uuid not null references public.clinica (id) on delete restrict,
  -- ISO 8601: 1 = lunes … 7 = domingo
  dia_semana smallint not null check (dia_semana between 1 and 7),
  abre time not null,
  cierra time not null,
  primary key (clinica_id, dia_semana),
  constraint horario_orden check (abre < cierra),
  constraint horario_turnos check (app.es_media_hora(abre) and app.es_media_hora(cierra))
);

alter table public.horario_atencion enable row level security;
revoke all on public.horario_atencion from anon;

create policy horario_select on public.horario_atencion
  for select to authenticated
  using (clinica_id = (select app.clinica_actual()));

create policy horario_insert on public.horario_atencion
  for insert to authenticated
  with check (clinica_id = (select app.clinica_actual()));

create policy horario_delete on public.horario_atencion
  for delete to authenticated
  using (clinica_id = (select app.clinica_actual()));

-- Guarda el horario semanal y la pausa en una sola transacción. Corre con los permisos de quien
-- llama, así que RLS sigue aplicando. p_dias: [{"dia_semana": 1, "abre": "09:00", "cierra": "17:30"}, …]
-- Sin p_pausa_inicio ni p_pausa_fin, la clínica queda sin pausa.
create function public.guardar_horario(
  p_dias jsonb,
  p_pausa_inicio time default null,
  p_pausa_fin time default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_clinica uuid := app.clinica_actual();
begin
  if v_clinica is null then
    raise exception 'Sin una usuaria activa no se puede guardar el horario.' using errcode = '42501';
  end if;

  delete from public.horario_atencion where clinica_id = v_clinica;

  insert into public.horario_atencion (clinica_id, dia_semana, abre, cierra)
  select v_clinica, (d ->> 'dia_semana')::smallint, (d ->> 'abre')::time, (d ->> 'cierra')::time
  from jsonb_array_elements(p_dias) as d;

  update public.clinica
  set pausa_inicio = p_pausa_inicio, pausa_fin = p_pausa_fin
  where id = v_clinica;
end;
$$;

revoke all on function public.guardar_horario(jsonb, time, time) from public, anon;
grant execute on function public.guardar_horario(jsonb, time, time) to authenticated;

-- Servicios: se crean y se editan (nombre, activo, orden); no se borran -----------------------

alter table public.servicio alter column clinica_id set default app.clinica_actual();

revoke insert, update on public.servicio from authenticated;
grant insert (clinica_id, nombre, activo, orden) on public.servicio to authenticated;
grant update (nombre, activo, orden) on public.servicio to authenticated;

create policy servicio_insert on public.servicio
  for insert to authenticated
  with check (clinica_id = (select app.clinica_actual()));

create policy servicio_update on public.servicio
  for update to authenticated
  using (clinica_id = (select app.clinica_actual()))
  with check (clinica_id = (select app.clinica_actual()));

-- Logo: bucket privado, una carpeta por clínica (seguridad-y-datos.md) ------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clinica', 'clinica', false, 2097152, array['image/png', 'image/jpeg', 'image/webp']);

create policy clinica_archivos_select on storage.objects
  for select to authenticated
  using (bucket_id = 'clinica' and (storage.foldername(name))[1] = (select app.clinica_actual())::text);

create policy clinica_archivos_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'clinica' and (storage.foldername(name))[1] = (select app.clinica_actual())::text);

create policy clinica_archivos_update on storage.objects
  for update to authenticated
  using (bucket_id = 'clinica' and (storage.foldername(name))[1] = (select app.clinica_actual())::text)
  with check (bucket_id = 'clinica' and (storage.foldername(name))[1] = (select app.clinica_actual())::text);
