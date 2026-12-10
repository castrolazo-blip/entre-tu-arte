-- ════════════════════════════════════════════════════════════════════════════
-- Si nos organizamos! · Rifas dentro de cada evento
--
-- El administrador crea una rifa (premio) y elige quién participa; la base de datos elige al
-- ganador al azar (no el teléfono de nadie). Todos los invitados del evento ven el premio, quién
-- ganó (primer nombre) y si participaron.
--
-- Requiere 20261112000000 … 20261116000000. Se puede ejecutar más de una vez.
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.sno_rifas (
  id            uuid primary key default gen_random_uuid(),
  evento_id     uuid not null references public.sno_eventos(id) on delete cascade,
  premio        text not null check (length(btrim(premio)) between 2 and 120),
  participantes uuid[] not null default '{}',
  ganador       uuid references public.sno_personas(id) on delete set null,
  rifada_en     timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists sno_rifas_evento_idx on public.sno_rifas (evento_id);

alter table public.sno_rifas enable row level security;
drop policy if exists sno_rifas_admin on public.sno_rifas;
create policy sno_rifas_admin on public.sno_rifas for all
  using (public.sno_es_admin()) with check (public.sno_es_admin());

-- Rifar (o volver a rifar): elige al azar entre los participantes que siguen invitados
create or replace function public.sno_rifar(p_rifa uuid) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare r sno_rifas; v_ganador uuid;
begin
  if not sno_es_admin() then raise exception 'sno:sin_permiso'; end if;
  select * into r from sno_rifas where id = p_rifa;
  if not found then raise exception 'sno:rifa_no_encontrada'; end if;
  select x into v_ganador from unnest(r.participantes) x
   where exists (select 1 from sno_invitados i where i.evento_id = r.evento_id and i.persona_id = x)
   order by random() limit 1;
  if v_ganador is null then raise exception 'sno:sin_participantes'; end if;
  update sno_rifas set ganador = v_ganador, rifada_en = now() where id = p_rifa;
  return v_ganador;
end $$;

-- La agenda incluye las rifas de cada evento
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
                    'visto', sp.visto_en is not null)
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
        'rifas', coalesce((select jsonb_agg(jsonb_build_object('id', rf.id, 'premio', rf.premio,
                    'participantes', cardinality(rf.participantes), 'participo', p.id = any(rf.participantes),
                    'ganador', (select split_part(btrim(g.nombre), ' ', 1) from sno_personas g where g.id = rf.ganador),
                    'gane', rf.ganador = p.id, 'rifada_en', rf.rifada_en) order by rf.created_at)
                    from sno_rifas rf where rf.evento_id = e.id), '[]'::jsonb)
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

revoke all on function public.sno_rifar(uuid) from public, anon;
grant execute on function public.sno_rifar(uuid) to authenticated;
grant execute on function public.sno_agenda(text) to anon, authenticated;

notify pgrst, 'reload schema';
