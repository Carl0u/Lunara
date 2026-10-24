-- T2 · Núcleo de acceso: clínica, usuarias y servicios (D-004, D-017, D-032, D-035).
-- Toda tabla lleva clinica_id y RLS. Las políticas comparan con app.clinica_actual(), que devuelve
-- null si la usuaria no existe o está desactivada: así una usuaria desactivada no ve nada.

create schema if not exists app;
grant usage on schema app to authenticated;

-- Nadie anónimo lee tablas: la reserva online (fase 2) entrará por funciones propias.
alter default privileges in schema public revoke all on tables from anon;

-- Clínica -------------------------------------------------------------------------------------

create table public.clinica (
  id uuid primary key default gen_random_uuid(),
  nombre_comercial text not null check (btrim(nombre_comercial) <> ''),
  creado_en timestamptz not null default now()
);

alter table public.clinica enable row level security;

-- Usuaria -------------------------------------------------------------------------------------
-- Enlazada a Supabase Auth con un correo interno sintético (D-017). Nunca se borra (se desactiva).

create table public.usuario (
  id uuid primary key references auth.users (id) on delete restrict,
  clinica_id uuid not null references public.clinica (id) on delete restrict,
  nombre_usuario text not null unique check (nombre_usuario ~ '^[a-z0-9._-]{3,30}$'),
  nombre text not null check (btrim(nombre) <> ''),
  activo boolean not null default true,
  es_propietaria boolean not null default false,
  creado_en timestamptz not null default now()
);

create index usuario_clinica_id_idx on public.usuario (clinica_id);
create unique index usuario_una_propietaria_por_clinica on public.usuario (clinica_id)
  where es_propietaria;

alter table public.usuario enable row level security;

-- Servicio ------------------------------------------------------------------------------------
-- Lista compartida por agenda, reserva y landing (RF-15). Se desactiva, no se borra.

create table public.servicio (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null references public.clinica (id) on delete restrict,
  nombre text not null check (btrim(nombre) <> ''),
  activo boolean not null default true,
  orden smallint not null default 0,
  creado_en timestamptz not null default now(),
  unique (clinica_id, nombre)
);

alter table public.servicio enable row level security;

revoke all on public.clinica, public.usuario, public.servicio from anon;

-- Clínica de la sesión ------------------------------------------------------------------------

create function app.clinica_actual()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.clinica_id
  from public.usuario u
  where u.id = (select auth.uid())
    and u.activo
$$;

comment on function app.clinica_actual() is
  'clinica_id de la usuaria autenticada; null si no existe o está desactivada.';

revoke all on function app.clinica_actual() from public;
grant execute on function app.clinica_actual() to authenticated;

-- Salvaguardas de usuario (D-032) -------------------------------------------------------------
-- Se aplican a todos, incluso a service_role y al panel de Supabase.

create function app.proteger_usuario()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Las usuarias no se borran: se desactivan.';
  end if;
  if old.es_propietaria and (not new.activo or not new.es_propietaria) then
    raise exception 'La cuenta de la propietaria no se puede desactivar.';
  end if;
  return new;
end;
$$;

create trigger usuario_proteger
  before update or delete on public.usuario
  for each row execute function app.proteger_usuario();

-- Políticas -----------------------------------------------------------------------------------
-- Por ahora solo lectura. La escritura llega con cada pantalla que la necesite (T4, F2).

create policy clinica_select on public.clinica
  for select to authenticated
  using (id = (select app.clinica_actual()));

create policy usuario_select on public.usuario
  for select to authenticated
  using (clinica_id = (select app.clinica_actual()));

create policy servicio_select on public.servicio
  for select to authenticated
  using (clinica_id = (select app.clinica_actual()));
