-- Bloque 3 (D-063) · Registro de auditoría: trazabilidad de accesos y cambios (AM 5216).
-- Los cambios los registran triggers en la base (no se pueden saltar desde la app); la apertura de
-- una ficha la registra la app con app.registrar_apertura. Nadie edita ni borra el registro, ni
-- siquiera desde el panel de Supabase.

create type public.auditoria_accion as enum (
  'crear',    -- paciente o historia nuevos
  'editar',   -- cambio de datos (en detalle: cada campo con su valor anterior y el nuevo)
  'firmar',   -- firma del paciente
  'marcar',   -- marca nueva en el odontograma
  'anular',   -- anulación de una marca del odontograma
  'abrir'     -- alguien abrió la ficha del paciente
);

create table public.auditoria (
  id bigint generated always as identity primary key,
  clinica_id uuid not null references public.clinica (id) on delete restrict,
  -- Quién lo hizo; null si fue desde el panel de Supabase (sin sesión de la app)
  usuario_id uuid references public.usuario (id) on delete restrict,
  paciente_id uuid references public.paciente (id) on delete restrict,
  tabla text not null,
  registro_id uuid,
  accion public.auditoria_accion not null,
  detalle jsonb,
  registrado_en timestamptz not null default now()
);

create index auditoria_clinica_fecha_idx on public.auditoria (clinica_id, registrado_en desc);
create index auditoria_paciente_fecha_idx on public.auditoria (paciente_id, registrado_en desc);

alter table public.auditoria enable row level security;
revoke all on public.auditoria from anon;
-- Solo lectura desde la app: lo escriben los triggers y app.registrar_apertura
revoke insert, update, delete, truncate on public.auditoria from authenticated;

-- Las dos usuarias lo ven (un solo nivel de permisos, D-032); otra clínica no
create policy auditoria_select on public.auditoria
  for select to authenticated
  using (clinica_id = (select app.clinica_actual()));

create function app.proteger_auditoria()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'El registro de auditoría no se edita ni se borra.';
end;
$$;

create trigger auditoria_proteger
  before update or delete on public.auditoria
  for each row execute function app.proteger_auditoria();
create trigger auditoria_proteger_truncate
  before truncate on public.auditoria
  for each statement execute function app.proteger_auditoria();

-- Campos que cambiaron entre dos versiones de una fila, con su valor anterior y el nuevo. Deja fuera
-- la autoría y las columnas calculadas, que cambian solas.
create function app.cambios(antes jsonb, despues jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    jsonb_object_agg(n.key, jsonb_build_object('antes', o.value, 'despues', n.value)),
    '{}'::jsonb
  )
  from jsonb_each(despues) n
  join jsonb_each(antes) o using (key)
  where n.value is distinct from o.value
    and n.key not in ('actualizado_en', 'actualizado_por', 'busqueda')
$$;

-- Paciente e historia: crear y editar ----------------------------------------------------------

create function app.auditar_cambio()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_paciente uuid := case
    when tg_table_name = 'paciente' then new.id
    else (to_jsonb(new) ->> 'paciente_id')::uuid
  end;
  v_detalle jsonb;
begin
  if tg_op = 'INSERT' then
    insert into public.auditoria (clinica_id, usuario_id, paciente_id, tabla, registro_id, accion)
    values (new.clinica_id, auth.uid(), v_paciente, tg_table_name, new.id, 'crear');
  else
    v_detalle := app.cambios(to_jsonb(old), to_jsonb(new));
    -- Guardar sin cambios no deja rastro
    if v_detalle <> '{}'::jsonb then
      insert into public.auditoria (clinica_id, usuario_id, paciente_id, tabla, registro_id, accion, detalle)
      values (new.clinica_id, auth.uid(), v_paciente, tg_table_name, new.id, 'editar', v_detalle);
    end if;
  end if;
  return null;
end;
$$;

create trigger paciente_auditar
  after insert or update on public.paciente
  for each row execute function app.auditar_cambio();
create trigger historia_auditar
  after insert or update on public.historia_clinica
  for each row execute function app.auditar_cambio();

-- Firma y odontograma: solo inserción ----------------------------------------------------------

create function app.auditar_firma()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.auditoria (clinica_id, usuario_id, paciente_id, tabla, registro_id, accion, detalle)
  values (new.clinica_id, auth.uid(), new.paciente_id, 'firma', new.id, 'firmar',
          jsonb_build_object('tipo', new.tipo));
  return null;
end;
$$;

create trigger firma_auditar
  after insert on public.firma
  for each row execute function app.auditar_firma();

create function app.auditar_odontograma()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.auditoria (clinica_id, usuario_id, paciente_id, tabla, registro_id, accion, detalle)
  values (
    new.clinica_id, auth.uid(), new.paciente_id, 'odontograma_registro', new.id,
    case when new.anula_a is null then 'marcar' else 'anular' end::public.auditoria_accion,
    jsonb_strip_nulls(jsonb_build_object(
      'diente', new.diente, 'diente_hasta', new.diente_hasta, 'cara', new.cara,
      'simbolo', new.simbolo, 'estado', new.estado, 'anula_a', new.anula_a
    ))
  );
  return null;
end;
$$;

create trigger odontograma_auditar
  after insert on public.odontograma_registro
  for each row execute function app.auditar_odontograma();

-- Apertura de una ficha -----------------------------------------------------------------------

-- Una apertura por usuaria y paciente cada 10 minutos: recargar o cambiar de pestaña no repite el
-- registro. Solo pacientes de la propia clínica.
create function app.registrar_apertura(p_paciente uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clinica uuid := app.clinica_actual();
begin
  if v_clinica is null or not exists (
    select 1 from public.paciente p where p.id = p_paciente and p.clinica_id = v_clinica
  ) then
    raise exception 'Paciente no encontrado.' using errcode = '42501';
  end if;
  if exists (
    select 1 from public.auditoria a
    where a.paciente_id = p_paciente
      and a.usuario_id = auth.uid()
      and a.accion = 'abrir'
      and a.registrado_en > now() - interval '10 minutes'
  ) then
    return;
  end if;
  insert into public.auditoria (clinica_id, usuario_id, paciente_id, tabla, registro_id, accion)
  values (v_clinica, auth.uid(), p_paciente, 'paciente', p_paciente, 'abrir');
end;
$$;

revoke all on function app.registrar_apertura(uuid) from public;
grant execute on function app.registrar_apertura(uuid) to authenticated;

-- La app llama por PostgREST, que solo ve el esquema public
create function public.registrar_apertura(p_paciente uuid)
returns void
language sql
security invoker
set search_path = ''
as $$
  select app.registrar_apertura(p_paciente)
$$;

revoke all on function public.registrar_apertura(uuid) from public, anon;
grant execute on function public.registrar_apertura(uuid) to authenticated;
