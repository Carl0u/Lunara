-- Bloque 4 (D-063) · Usuarias desde Configuración (D-032, D-047, AM 5216: clave personal).
-- Desde la app nadie escribe en `usuario`: todo pasa por la Edge Function `usuarias`, que valida la
-- sesión, hace los cambios de Auth con service_role y llama a estas funciones, que solo puede
-- ejecutar service_role. Cada función deja el cambio en la auditoría con la usuaria que lo hizo.

alter table public.usuario
  add column debe_cambiar_contrasena boolean not null default false;

comment on column public.usuario.debe_cambiar_contrasena is
  'Tiene una contraseña temporal (recién creada o restablecida): no ve datos hasta cambiarla.';

revoke insert, update, delete, truncate on public.usuario from authenticated;

-- Cada usuaria ve siempre su propia fila, aunque esté desactivada o deba cambiar su contraseña: así
-- el ingreso sabe qué mostrarle. Al resto de la clínica lo sigue filtrando app.clinica_actual().
create policy usuario_select_propia on public.usuario
  for select to authenticated
  using (id = (select auth.uid()));

-- Clínica de una usuaria si puede trabajar: activa y con su contraseña personal
create function app.clinica_de(p_usuaria uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select u.clinica_id
  from public.usuario u
  where u.id = p_usuaria
    and u.activo
    and not u.debe_cambiar_contrasena
$$;

revoke all on function app.clinica_de(uuid) from public;

-- Con una contraseña temporal no se ve ningún dato hasta cambiarla, ni siquiera por la API
create or replace function app.clinica_actual()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select app.clinica_de((select auth.uid()))
$$;

comment on function app.clinica_actual() is
  'clinica_id de la usuaria autenticada; null si no existe, está desactivada o tiene una contraseña temporal.';

-- Auditoría de usuarias ------------------------------------------------------------------------

alter type public.auditoria_accion add value 'desactivar';
alter type public.auditoria_accion add value 'reactivar';
alter type public.auditoria_accion add value 'restablecer';         -- contraseña temporal nueva
alter type public.auditoria_accion add value 'cambiar_contrasena';  -- la usuaria cambió la suya

-- En detalle va el nombre de la usuaria afectada en ese momento, para leer el registro sin cruces
create function app.auditar_usuaria(
  p_clinica uuid,
  p_actor uuid,
  p_usuaria uuid,
  p_accion public.auditoria_accion,
  p_detalle jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.auditoria (clinica_id, usuario_id, tabla, registro_id, accion, detalle)
  values (p_clinica, p_actor, 'usuario', p_usuaria, p_accion, p_detalle)
$$;

revoke all on function app.auditar_usuaria(uuid, uuid, uuid, public.auditoria_accion, jsonb) from public;

-- Usuaria de la misma clínica que quien pide el cambio, o error
create function app.usuaria_de_la_clinica(p_clinica uuid, p_usuaria uuid)
returns public.usuario
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_usuaria public.usuario;
begin
  select * into v_usuaria from public.usuario where id = p_usuaria and clinica_id = p_clinica;
  if not found then
    raise exception 'La usuaria no existe en esta clínica.' using errcode = 'P0002';
  end if;
  return v_usuaria;
end;
$$;

revoke all on function app.usuaria_de_la_clinica(uuid, uuid) from public;

create function app.exigir_clinica(p_actor uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_clinica uuid := app.clinica_de(p_actor);
begin
  if v_clinica is null then
    raise exception 'Solo una usuaria activa puede hacer este cambio.' using errcode = '42501';
  end if;
  return v_clinica;
end;
$$;

revoke all on function app.exigir_clinica(uuid) from public;

-- Funciones que llama la Edge Function (solo service_role) -------------------------------------
-- p_actor es la usuaria de la sesión, que la Edge Function ya validó con su token.

-- Usuaria nueva con contraseña temporal. La cuenta de Auth ya la creó la Edge Function.
create function public.usuaria_crear(p_actor uuid, p_id uuid, p_nombre_usuario text, p_nombre text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clinica uuid := app.exigir_clinica(p_actor);
begin
  insert into public.usuario (id, clinica_id, nombre_usuario, nombre, debe_cambiar_contrasena)
  values (p_id, v_clinica, p_nombre_usuario, btrim(p_nombre), true);
  perform app.auditar_usuaria(v_clinica, p_actor, p_id, 'crear', jsonb_build_object('nombre', btrim(p_nombre)));
end;
$$;

-- Marca la contraseña como temporal. La contraseña nueva la pone la Edge Function después.
create function public.usuaria_restablecer(p_actor uuid, p_usuaria uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clinica uuid := app.exigir_clinica(p_actor);
  v_usuaria public.usuario := app.usuaria_de_la_clinica(v_clinica, p_usuaria);
begin
  if p_usuaria = p_actor then
    raise exception 'La contraseña propia se cambia en Mi cuenta.' using errcode = 'LU001';
  end if;
  update public.usuario set debe_cambiar_contrasena = true where id = p_usuaria;
  perform app.auditar_usuaria(v_clinica, p_actor, p_usuaria, 'restablecer',
                              jsonb_build_object('nombre', v_usuaria.nombre));
end;
$$;

-- Desactiva o reactiva. Nadie se desactiva a sí misma ni a la propietaria (D-032).
create function public.usuaria_cambiar_estado(p_actor uuid, p_usuaria uuid, p_activo boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clinica uuid := app.exigir_clinica(p_actor);
  v_usuaria public.usuario := app.usuaria_de_la_clinica(v_clinica, p_usuaria);
begin
  if p_usuaria = p_actor then
    raise exception 'Nadie se desactiva a sí misma.' using errcode = 'LU001';
  end if;
  if v_usuaria.es_propietaria and not p_activo then
    raise exception 'La cuenta de la propietaria no se puede desactivar.' using errcode = 'LU002';
  end if;
  if v_usuaria.activo = p_activo then
    return;
  end if;
  update public.usuario set activo = p_activo where id = p_usuaria;
  perform app.auditar_usuaria(v_clinica, p_actor, p_usuaria,
                              case when p_activo then 'reactivar' else 'desactivar' end::public.auditoria_accion,
                              jsonb_build_object('nombre', v_usuaria.nombre));
end;
$$;

-- Cada usuaria cambia su propio nombre visible (el nombre de usuario no cambia: es su correo, D-017)
create function public.usuaria_renombrar(p_actor uuid, p_nombre text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clinica uuid := app.exigir_clinica(p_actor);
  v_antes text;
begin
  select nombre into v_antes from public.usuario where id = p_actor;
  if v_antes = btrim(p_nombre) then
    return;
  end if;
  update public.usuario set nombre = btrim(p_nombre) where id = p_actor;
  perform app.auditar_usuaria(v_clinica, p_actor, p_actor, 'editar',
                              jsonb_build_object('nombre', jsonb_build_object('antes', v_antes, 'despues', btrim(p_nombre))));
end;
$$;

-- La usuaria ya cambió su contraseña en Auth: vuelve a ver los datos. Sirve también con la
-- contraseña temporal, que es justo cuando se usa.
create function public.usuaria_contrasena_cambiada(p_actor uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuaria public.usuario;
begin
  select * into v_usuaria from public.usuario where id = p_actor and activo;
  if not found then
    raise exception 'Solo una usuaria activa puede hacer este cambio.' using errcode = '42501';
  end if;
  update public.usuario set debe_cambiar_contrasena = false where id = p_actor;
  perform app.auditar_usuaria(v_usuaria.clinica_id, p_actor, p_actor, 'cambiar_contrasena',
                              jsonb_build_object('nombre', v_usuaria.nombre));
end;
$$;

revoke all on function public.usuaria_crear(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.usuaria_restablecer(uuid, uuid) from public, anon, authenticated;
revoke all on function public.usuaria_cambiar_estado(uuid, uuid, boolean) from public, anon, authenticated;
revoke all on function public.usuaria_renombrar(uuid, text) from public, anon, authenticated;
revoke all on function public.usuaria_contrasena_cambiada(uuid) from public, anon, authenticated;
grant execute on function public.usuaria_crear(uuid, uuid, text, text) to service_role;
grant execute on function public.usuaria_restablecer(uuid, uuid) to service_role;
grant execute on function public.usuaria_cambiar_estado(uuid, uuid, boolean) to service_role;
grant execute on function public.usuaria_renombrar(uuid, text) to service_role;
grant execute on function public.usuaria_contrasena_cambiada(uuid) to service_role;
