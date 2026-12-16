-- Lista de deseos POR AMIGO SECRETO: cada sorteo tiene la suya (antes era una sola por persona
-- y salía igual en todos los eventos). Se guarda en sno_sorteo_participantes.deseo.

-- 1) Para no perder lo ya escrito: la lista general se copia a cada sorteo donde la persona está
--    (después cada quien la ajusta en cada evento).
update public.sno_sorteo_participantes sp set deseo = p.deseo
  from public.sno_personas p
 where p.id = sp.persona_id and sp.deseo is null and p.deseo is not null;

-- 2) Escribir la lista de UN sorteo (sin sorteo = la general de antes, por compatibilidad)
drop function if exists public.sno_mi_deseo(text, text);
create or replace function public.sno_mi_deseo(p_token text, p_deseo text, p_sorteo uuid default null) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare v_persona uuid;
begin
  select id into v_persona from sno_personas where token = p_token and activo;
  if v_persona is null then raise exception 'sno:enlace_invalido'; end if;
  if length(coalesce(p_deseo, '')) > 500 then raise exception 'sno:deseo_largo'; end if;
  if p_sorteo is null then
    update sno_personas set deseo = nullif(btrim(p_deseo), ''), actualizado_en = now() where id = v_persona;
  else
    update sno_sorteo_participantes set deseo = nullif(btrim(p_deseo), '')
     where sorteo_id = p_sorteo and persona_id = v_persona;
    if not found then raise exception 'sno:sin_sorteo'; end if;
    update sno_personas set actualizado_en = now() where id = v_persona;
  end if;
  return true;
end $$;
revoke all on function public.sno_mi_deseo(text, text, uuid) from public;
grant execute on function public.sno_mi_deseo(text, text, uuid) to anon, authenticated;

-- 3) Al descubrir a quién le tocó: la lista de esa persona EN ESTE sorteo
create or replace function public.sno_ver_amigo(p_token text, p_sorteo uuid) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare v_persona uuid; v_amigo uuid;
begin
  select id into v_persona from sno_personas where token = p_token and activo;
  if v_persona is null then raise exception 'sno:enlace_invalido'; end if;
  select regala_a into v_amigo from sno_sorteo_asignaciones where sorteo_id = p_sorteo and persona_id = v_persona;
  if v_amigo is null then raise exception 'sno:sin_sorteo'; end if;
  update sno_sorteo_participantes set visto_en = coalesce(visto_en, now())
   where sorteo_id = p_sorteo and persona_id = v_persona;
  update sno_personas set actualizado_en = now() where id = v_persona;
  return (select jsonb_build_object('nombre', p.nombre, 'deseo', sp.deseo)
            from sno_personas p join sno_sorteo_participantes sp on sp.persona_id = p.id and sp.sorteo_id = p_sorteo
           where p.id = v_amigo);
end $$;

-- 4) La agenda trae la lista propia de cada sorteo (amigo.deseo)
create or replace function public.sno_agenda(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare p sno_personas; v_hoy date := sno_hoy();
begin
  select * into p from sno_personas where token = p_token and activo;
  if not found then return jsonb_build_object('estado', 'no_encontrado'); end if;
  return jsonb_build_object(
    'estado', 'ok', 'hoy', v_hoy, 'nombre', p.nombre, 'deseo', p.deseo,
    'eventos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'titulo', e.titulo, 'descripcion', e.descripcion, 'lugar', e.lugar,
        'desde', e.desde, 'hasta', e.hasta, 'dias', e.dias,
        'hora_inicio', to_char(e.hora_inicio, 'HH24:MI'), 'hora_fin', to_char(e.hora_fin, 'HH24:MI'),
        'fecha_limite', e.fecha_limite, 'estado', e.estado, 'ronda', e.ronda,
        'opciones', case when e.estado in ('votacion', 'cerrada') then to_jsonb(e.opciones) else '[]'::jsonb end,
        'fecha_elegida', e.fecha_elegida,
        'respondio', i.respondio_en is not null,
        'mi_voto', (select v.fecha from sno_votos v where v.evento_id = e.id and v.persona_id = p.id and v.ronda = e.ronda),
        'amigo', (select jsonb_build_object('id', s.id, 'monto', s.monto, 'mensaje', s.mensaje,
                    'fecha_intercambio', s.fecha_intercambio, 'estado', s.estado,
                    'participantes', (select count(*) from sno_sorteo_participantes x where x.sorteo_id = s.id),
                    'visto', sp.visto_en is not null, 'deseo', sp.deseo)
                    from sno_sorteos s join sno_sorteo_participantes sp on sp.sorteo_id = s.id and sp.persona_id = p.id
                   where s.evento_id = e.id),
        'encargos', coalesce((select jsonb_agg(jsonb_build_object('id', en.id, 'nombre', en.nombre, 'detalle', en.detalle,
                    'cupos', en.cupos,
                    'responsables', coalesce((select jsonb_agg(jsonb_build_object('nombre', split_part(btrim(pr.nombre), ' ', 1),
                                       'yo', pr.id = p.id, 'gasto', r.gasto) order by r.created_at)
                                     from sno_encargo_responsables r join sno_personas pr on pr.id = r.persona_id
                                    where r.encargo_id = en.id), '[]'::jsonb)) order by en.orden, en.created_at)
                    from sno_encargos en where en.evento_id = e.id), '[]'::jsonb),
        'comida', (select jsonb_object_agg(q.tipo, jsonb_build_object('id', q.id, 'estado', q.estado,
                      'opciones', to_jsonb(q.opciones), 'resultado', q.resultado,
                      'mi_voto', (select v.opcion from sno_encuesta_votos v where v.encuesta_id = q.id and v.persona_id = p.id),
                      'conteo', coalesce((select jsonb_object_agg(opcion, n) from (select opcion, count(*) n from sno_encuesta_votos
                                   where encuesta_id = q.id group by opcion) c), '{}'::jsonb)))
                    from sno_encuestas q where q.evento_id = e.id),
        'reparto', (select jsonb_agg(jsonb_build_object('id', pi.id, 'nombre', split_part(btrim(pi.nombre), ' ', 1),
                      'yo', pi.id = p.id, 'paga', ii.paga,
                      'pagado', coalesce((select sum(r.gasto) from sno_encargo_responsables r join sno_encargos en on en.id = r.encargo_id
                                           where en.evento_id = e.id and r.persona_id = pi.id), 0)) order by pi.nombre)
                    from sno_invitados ii join sno_personas pi on pi.id = ii.persona_id where ii.evento_id = e.id),
        'fotos_max', e.fotos_max,
        'fotos', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'ruta', f.ruta,
                    'de', split_part(btrim(pf.nombre), ' ', 1), 'mia', f.persona_id = p.id) order by f.created_at desc)
                    from sno_fotos f join sno_personas pf on pf.id = f.persona_id where f.evento_id = e.id), '[]'::jsonb)
      ) order by case e.estado when 'votacion' then 0 when 'disponibilidad' then 1 when 'cerrada' then 2 else 3 end,
                 coalesce(e.fecha_elegida, e.desde))
        from sno_invitados i join sno_eventos e on e.id = i.evento_id
       where i.persona_id = p.id and e.estado <> 'cancelado'
         and (e.estado <> 'confirmado' or e.fecha_elegida >= v_hoy - 30)), '[]'::jsonb),
    'bloqueos', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.id, 'fecha', b.fecha,
               'desde', to_char(b.hora_desde, 'HH24:MI'), 'hasta', to_char(b.hora_hasta, 'HH24:MI'))
               order by b.fecha, b.hora_desde nulls first)
        from sno_bloqueos b where b.persona_id = p.id and b.fecha >= v_hoy), '[]'::jsonb));
end $$;
grant execute on function public.sno_agenda(text) to anon, authenticated;

notify pgrst, 'reload schema';
