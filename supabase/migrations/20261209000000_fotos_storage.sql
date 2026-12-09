-- 1.5.0: fotos en Supabase Storage y consulta de «servidor activo».

-- Bucket privado: sólo la función c2-fotos (con la clave de servicio) lee y escribe.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 1048576, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = 1048576, allowed_mime_types = array['image/jpeg'];

-- La función c2-fotos valida el código del equipo con c2_team.
grant execute on function public.c2_team(text) to service_role;

-- Consulta mínima para la tarea que mantiene el servidor activo (no lee datos).
create or replace function public.c2_ping() returns text
language sql stable set search_path = '' as $$ select 'ok'::text $$;
revoke all on function public.c2_ping() from public, authenticated;
grant execute on function public.c2_ping() to anon;
