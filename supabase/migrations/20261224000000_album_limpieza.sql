-- ════════════════════════════════════════════════════════════════════════════
-- Si nos organizamos! · Álbum: espacio usado y archivos sueltos (solo administrador)
--
-- Cuando un invitado borra su foto, sale del álbum pero el archivo queda guardado; lo mismo
-- con subidas que fallaron a medias. Esta función le dice al administrador cuánto ocupa el
-- álbum de un evento y qué archivos ya no están en el álbum, para que el panel los borre.
-- Se puede ejecutar más de una vez.
-- ════════════════════════════════════════════════════════════════════════════

create or replace function public.sno_album_espacio(p_evento uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sno_es_admin() then raise exception 'sno:solo_admin'; end if;
  return jsonb_build_object(
    'bytes', coalesce((select sum(coalesce((o.metadata->>'size')::bigint, 0)) from storage.objects o
                        where o.bucket_id = 'sno-fotos' and o.name like 'eventos/' || p_evento::text || '/%'), 0),
    'sueltas', coalesce((select jsonb_agg(o.name) from storage.objects o
                          where o.bucket_id = 'sno-fotos' and o.name like 'eventos/' || p_evento::text || '/%'
                            and o.created_at < now() - interval '1 hour'
                            and not exists (select 1 from sno_fotos f where f.ruta = o.name)), '[]'::jsonb));
end $$;
revoke all on function public.sno_album_espacio(uuid) from public, anon;
grant execute on function public.sno_album_espacio(uuid) to authenticated;
