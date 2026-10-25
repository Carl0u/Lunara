-- T5 · Pacientes (RF-05 a RF-08, D-041, D-042). Un paciente no se borra: se desactiva.

create extension if not exists unaccent with schema extensions;

create type public.tipo_documento as enum ('cedula', 'pasaporte', 'sin_documento');
create type public.canal_llegada as enum ('whatsapp', 'llamada', 'instagram', 'agenda_online', 'referido');

-- Texto en minúsculas y sin acentos, para buscar "jose" y encontrar "José".
create function app.sin_acentos(texto text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select lower(extensions.unaccent('extensions.unaccent'::regdictionary, texto))
$$;

-- Último N° de historia entregado por clínica (D-041).
alter table public.clinica add column ultimo_numero_historia integer not null default 0;

create table public.paciente (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null default app.clinica_actual() references public.clinica (id) on delete restrict,
  -- Lo asigna siempre el trigger paciente_numero_historia; el default solo lo vuelve opcional al insertar.
  numero_historia integer not null default 0,
  nombres text not null check (btrim(nombres) <> ''),
  apellidos text not null check (btrim(apellidos) <> ''),
  tipo_documento public.tipo_documento not null,
  numero_documento text,
  fecha_nacimiento date not null check (fecha_nacimiento >= date '1900-01-01'),
  profesion text,
  celular text not null check (celular ~ '^09[0-9]{8}$'),
  correo text check (correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  canal_llegada public.canal_llegada,
  activo boolean not null default true,
  busqueda text generated always as (
    app.sin_acentos(nombres || ' ' || apellidos || ' ' || coalesce(numero_documento, '') || ' ' || celular)
  ) stored,
  creado_en timestamptz not null default now(),
  creado_por uuid default auth.uid() references public.usuario (id),
  actualizado_en timestamptz,
  actualizado_por uuid references public.usuario (id),
  unique (clinica_id, numero_historia),
  constraint paciente_documento_segun_tipo check ((tipo_documento = 'sin_documento') = (numero_documento is null)),
  -- El dígito verificador de la cédula solo se avisa en la pantalla (D-042); aquí, el formato.
  constraint paciente_cedula_formato check (tipo_documento <> 'cedula' or numero_documento ~ '^[0-9]{10}$'),
  constraint paciente_pasaporte_formato check (tipo_documento <> 'pasaporte' or btrim(numero_documento) <> '')
);

-- Un documento no se repite dentro de la clínica (evita pacientes duplicados).
create unique index paciente_documento_unico on public.paciente (clinica_id, numero_documento)
  where numero_documento is not null;
create index paciente_clinica_apellidos_idx on public.paciente (clinica_id, apellidos, nombres);

alter table public.paciente enable row level security;
revoke all on public.paciente from anon;

-- Solo los datos del paciente se escriben desde la app; N° de historia y autoría los pone la base.
revoke insert, update on public.paciente from authenticated;
grant insert (
  nombres, apellidos, tipo_documento, numero_documento, fecha_nacimiento, profesion, celular,
  correo, canal_llegada
) on public.paciente to authenticated;
grant update (
  nombres, apellidos, tipo_documento, numero_documento, fecha_nacimiento, profesion, celular,
  correo, canal_llegada, activo
) on public.paciente to authenticated;

create policy paciente_select on public.paciente
  for select to authenticated
  using (clinica_id = (select app.clinica_actual()));

create policy paciente_insert on public.paciente
  for insert to authenticated
  with check (clinica_id = (select app.clinica_actual()));

create policy paciente_update on public.paciente
  for update to authenticated
  using (clinica_id = (select app.clinica_actual()))
  with check (clinica_id = (select app.clinica_actual()));

-- Asigna el N° de historia correlativo. El UPDATE bloquea la fila de la clínica, así que dos
-- registros a la vez no reciben el mismo número; si el registro falla, el contador se deshace.
create function app.asignar_numero_historia()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.clinica
  set ultimo_numero_historia = ultimo_numero_historia + 1
  where id = new.clinica_id
  returning ultimo_numero_historia into new.numero_historia;
  return new;
end;
$$;

create trigger paciente_numero_historia
  before insert on public.paciente
  for each row execute function app.asignar_numero_historia();

-- Fecha de nacimiento no futura (hora de Ecuador), autoría de cambios y sin borrado.
create function app.proteger_paciente()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Los pacientes no se borran: se desactivan.';
  end if;
  if new.fecha_nacimiento > (now() at time zone 'America/Guayaquil')::date then
    raise exception 'La fecha de nacimiento no puede ser futura.';
  end if;
  if tg_op = 'UPDATE' then
    new.numero_historia := old.numero_historia;
    new.actualizado_en := now();
    new.actualizado_por := auth.uid();
  end if;
  return new;
end;
$$;

create trigger paciente_proteger
  before insert or update or delete on public.paciente
  for each row execute function app.proteger_paciente();
