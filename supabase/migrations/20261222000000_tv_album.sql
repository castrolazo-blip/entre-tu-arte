-- ════════════════════════════════════════════════════════════════════════════
-- Si nos organizamos! · La TV pasa las fotos del álbum
--
-- La pantalla de bienvenida de la TV va mostrando las fotos que los invitados suben al álbum.
-- La TV no inicia sesión: con el id del evento (que solo tiene quien recibió el enlace de la TV)
-- lee el nombre de la fiesta y la lista de fotos (ruta pública y de quién es).
-- ════════════════════════════════════════════════════════════════════════════

create or replace function public.sno_tv(p_evento uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'titulo', e.titulo,
    'fotos', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'ruta', f.ruta,
                 'de', split_part(btrim(p.nombre), ' ', 1)) order by f.created_at)
               from sno_fotos f join sno_personas p on p.id = f.persona_id
              where f.evento_id = e.id), '[]'::jsonb))
    from sno_eventos e
   where e.id = p_evento and e.estado <> 'cancelado'
$$;
revoke all on function public.sno_tv(uuid) from public;
grant execute on function public.sno_tv(uuid) to anon, authenticated;

notify pgrst, 'reload schema';
