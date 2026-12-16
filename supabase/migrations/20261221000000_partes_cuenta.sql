-- ════════════════════════════════════════════════════════════════════════════
-- Si nos organizamos! · Quién paga qué parte de la cuenta
--
-- Por defecto cada gasto se divide entre todos los que entran en el reparto (sno_invitados.paga).
-- El organizador puede sacar a alguien de UNA cosa (ej.: Ivonne no come carne → no paga la carne,
-- pero sí el postre). Cada fila = «esta persona no paga este encargo».
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.sno_encargo_exentos (
  encargo_id uuid not null references public.sno_encargos(id) on delete cascade,
  persona_id uuid not null references public.sno_personas(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (encargo_id, persona_id)
);
create index if not exists sno_encargo_exentos_persona_idx on public.sno_encargo_exentos (persona_id);
alter table public.sno_encargo_exentos enable row level security;
drop policy if exists sno_encargo_exentos_admin on public.sno_encargo_exentos;
create policy sno_encargo_exentos_admin on public.sno_encargo_exentos for all
  using (public.sno_es_admin()) with check (public.sno_es_admin());

-- La agenda del invitado trae, en cada encargo, quiénes no lo pagan (para calcular su parte)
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
                                    where r.encargo_id = en.id), '[]'::jsonb),
                    'exentos', coalesce((select jsonb_agg(x.persona_id) from sno_encargo_exentos x where x.encargo_id = en.id), '[]'::jsonb))
                    order by en.orden, en.created_at)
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
