-- T6 · Odontograma (RF-34, RF-35, RF-37; D-016, D-037, D-046).
-- Solo inserción: una marca no se edita ni se borra. Una marca equivocada se ANULA con un registro
-- nuevo que apunta a ella (anula_a): sale del odontograma, pero queda en el historial.

-- Símbolos de la leyenda del Word. Los que tienen un solo color lo llevan en el nombre; endodoncia,
-- corona y prótesis usan `estado` (rojo = por hacer, azul = realizado, D-046a).
create type public.odontograma_simbolo as enum (
  'caries',               -- cara, rojo
  'obturado',             -- cara, azul
  'sellante_necesario',   -- rojo
  'sellante_realizado',   -- azul
  'extraccion_indicada',  -- rojo
  'perdida_caries',       -- azul
  'perdida_otra_causa',   -- color de la leyenda
  'endodoncia',
  'corona',
  'protesis_fija',        -- de diente a diente_hasta
  'protesis_removible',   -- de diente a diente_hasta
  'protesis_total'        -- toda la arcada del diente
);
create type public.odontograma_estado as enum ('por_hacer', 'realizado');
create type public.diente_cara as enum ('vestibular', 'lingual', 'mesial', 'distal', 'oclusal');

-- Fila del odontograma (FDI): permanentes 11-48, temporales 51-85. Null si el diente no existe.
create function app.fila_diente(diente smallint)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when diente / 10 in (1, 2) and diente % 10 between 1 and 8 then 'permanente_superior'
    when diente / 10 in (3, 4) and diente % 10 between 1 and 8 then 'permanente_inferior'
    when diente / 10 in (5, 6) and diente % 10 between 1 and 5 then 'temporal_superior'
    when diente / 10 in (7, 8) and diente % 10 between 1 and 5 then 'temporal_inferior'
  end
$$;

create table public.odontograma_registro (
  id uuid primary key default gen_random_uuid(),
  clinica_id uuid not null default app.clinica_actual() references public.clinica (id) on delete restrict,
  paciente_id uuid not null references public.paciente (id) on delete restrict,
  diente smallint not null check (app.fila_diente(diente) is not null),
  diente_hasta smallint,
  cara public.diente_cara,
  simbolo public.odontograma_simbolo,
  estado public.odontograma_estado,
  anula_a uuid references public.odontograma_registro (id) on delete restrict,
  registrado_por uuid default auth.uid() references public.usuario (id),
  registrado_en timestamptz not null default now(),
  -- O es una marca (símbolo) o es la anulación de una marca
  constraint odontograma_marca_o_anulacion check ((simbolo is null) = (anula_a is not null)),
  constraint odontograma_cara_solo_caries_obturado check (
    (simbolo in ('caries', 'obturado')) = (cara is not null)
  ),
  constraint odontograma_estado_segun_simbolo check (
    (simbolo in ('endodoncia', 'corona', 'protesis_fija', 'protesis_removible', 'protesis_total'))
      = (estado is not null)
  ),
  constraint odontograma_protesis_misma_fila check (
    (simbolo in ('protesis_fija', 'protesis_removible')) = (diente_hasta is not null)
    and (diente_hasta is null or (diente_hasta <> diente and app.fila_diente(diente_hasta) = app.fila_diente(diente)))
  )
);

create index odontograma_registro_paciente_idx on public.odontograma_registro (paciente_id, registrado_en);

alter table public.odontograma_registro enable row level security;
revoke all on public.odontograma_registro from anon;
revoke insert, update, delete on public.odontograma_registro from authenticated;
-- El id lo puede generar la app: si un doble toque o un reintento manda la misma marca dos veces,
-- la segunda choca con la clave primaria en lugar de duplicarse.
grant insert (id, paciente_id, diente, diente_hasta, cara, simbolo, estado, anula_a)
  on public.odontograma_registro to authenticated;

create policy odontograma_select on public.odontograma_registro
  for select to authenticated
  using (clinica_id = (select app.clinica_actual()));

-- Solo pacientes de la propia clínica (la subconsulta también pasa por la RLS de paciente)
create policy odontograma_insert on public.odontograma_registro
  for insert to authenticated
  with check (
    clinica_id = (select app.clinica_actual())
    and exists (select 1 from public.paciente p where p.id = paciente_id)
  );

-- Sin UPDATE ni DELETE para nadie (seguridad-y-datos.md). La anulación debe apuntar a una marca
-- vigente del mismo paciente.
create function app.proteger_odontograma()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' then
    raise exception 'El odontograma no se edita ni se borra: una marca se anula con un registro nuevo.';
  end if;
  if new.anula_a is not null then
    if not exists (
      select 1 from public.odontograma_registro r
      where r.id = new.anula_a and r.paciente_id = new.paciente_id and r.simbolo is not null
    ) then
      raise exception 'Solo se anula una marca del mismo paciente.';
    end if;
    if exists (select 1 from public.odontograma_registro r where r.anula_a = new.anula_a) then
      raise exception 'Esa marca ya está anulada.';
    end if;
  end if;
  return new;
end;
$$;

create trigger odontograma_proteger
  before insert or update or delete on public.odontograma_registro
  for each row execute function app.proteger_odontograma();
