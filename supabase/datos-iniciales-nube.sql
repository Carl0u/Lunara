-- Datos iniciales del proyecto de la demo en la nube. NO lleva contraseñas.
-- Se corre una vez en el SQL Editor de supabase.com, DESPUÉS de crear en Authentication → Users:
--   principal@usuarios.lunara.invalid  (propietaria)
--   suplente@usuarios.lunara.invalid
-- Si se corre dos veces no duplica nada.
-- (Supabase local no lo usa: allí los datos salen de seed.sql.)

insert into public.clinica (nombre_comercial)
select 'Smile Dental Studio'
where not exists (select 1 from public.clinica);

insert into public.usuario (id, clinica_id, nombre_usuario, nombre, es_propietaria)
select u.id, c.id, v.nombre_usuario, v.nombre, v.es_propietaria
from (values
  ('principal', 'Od. Principal (demo)', true),
  ('suplente', 'Od. Suplente (demo)', false)
) as v (nombre_usuario, nombre, es_propietaria)
join auth.users u on u.email = v.nombre_usuario || '@usuarios.lunara.invalid'
cross join (select id from public.clinica order by creado_en limit 1) c
on conflict (id) do nothing;

-- Servicios iniciales (D-035), en el orden de la clínica.
insert into public.servicio (clinica_id, nombre, orden)
select c.id, s.nombre, s.orden
from (values
  (1, 'Ortodoncia preventiva'),
  (2, 'Restauraciones dentales'),
  (3, 'Blanqueamiento dental'),
  (4, 'Extracciones simples y de muelas del juicio'),
  (5, 'Prótesis dental'),
  (6, 'Endodoncia'),
  (7, 'Diseño de sonrisa'),
  (8, 'Ortodoncia convencional y especializada')
) as s (orden, nombre)
cross join (select id from public.clinica order by creado_en limit 1) c
on conflict (clinica_id, nombre) do nothing;

-- Comprobación: deben salir 2 usuarias y 8 servicios.
select
  (select count(*) from public.usuario) as usuarias,
  (select count(*) from public.servicio) as servicios;
