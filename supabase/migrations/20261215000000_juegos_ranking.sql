-- ════════════════════════════════════════════════════════════════════════════
-- Si nos organizamos! · Resumen de la noche y ranking histórico de los juegos
--
-- Cada partida terminada (Bingo, Adivina la marca, El impostor, El más rápido) se guarda
-- desde el panel del administrador. Las partidas con bots (modo prueba) no se guardan.
-- Puntos de ranking: Bingo ganador 5 · Marca y Más rápido 5/3/1 · Impostor: el impostor
-- que gana 3, si lo descubren 1 a cada uno del grupo.
-- Los invitados ven el resumen del evento y el ranking de los eventos donde están invitados.
--
-- Requiere 20261112000000. Se puede ejecutar más de una vez.
-- ════════════════════════════════════════════════════════════════════════════

create table if not exists public.sno_partidas (
  id         uuid primary key default gen_random_uuid(),
  evento_id  uuid not null references public.sno_eventos(id) on delete cascade,
  juego      text not null check (juego in ('bingo', 'marca', 'impostor', 'rapido')),
  clave      text not null,
  detalle    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (evento_id, juego, clave)
);
create index if not exists sno_partidas_evento_idx on public.sno_partidas (evento_id, created_at);

create table if not exists public.sno_partida_jugadores (
  partida_id uuid not null references public.sno_partidas(id) on delete cascade,
  persona_id uuid not null references public.sno_personas(id) on delete cascade,
  puntos     int not null default 0 check (puntos between 0 and 100),
  marcador   int,
  lugar      int,
  gano       boolean not null default false,
  primary key (partida_id, persona_id)
);
create index if not exists sno_partida_jugadores_persona_idx on public.sno_partida_jugadores (persona_id);

alter table public.sno_partidas enable row level security;
alter table public.sno_partida_jugadores enable row level security;
drop policy if exists sno_partidas_admin on public.sno_partidas;
create policy sno_partidas_admin on public.sno_partidas for all
  using (public.sno_es_admin()) with check (public.sno_es_admin());
drop policy if exists sno_partida_jugadores_admin on public.sno_partida_jugadores;
create policy sno_partida_jugadores_admin on public.sno_partida_jugadores for all
  using (public.sno_es_admin()) with check (public.sno_es_admin());

-- Administrador: guarda una partida terminada (una sola vez por clave).
-- p_datos = { detalle: {...}, jugadores: [{ id, puntos, marcador, lugar, gano }] }
create or replace function public.sno_guardar_partida(p_evento uuid, p_juego text, p_clave text, p_datos jsonb) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare v_id uuid;
begin
  if not sno_es_admin() then raise exception 'sno:solo_admin'; end if;
  insert into sno_partidas (evento_id, juego, clave, detalle)
  values (p_evento, p_juego, p_clave, coalesce(p_datos -> 'detalle', '{}'::jsonb))
  on conflict (evento_id, juego, clave) do nothing
  returning id into v_id;
  if v_id is null then return null; end if;
  insert into sno_partida_jugadores (partida_id, persona_id, puntos, marcador, lugar, gano)
  select v_id, p.id, least(greatest(coalesce((j ->> 'puntos')::int, 0), 0), 100), (j ->> 'marcador')::int,
         (j ->> 'lugar')::int, coalesce((j ->> 'gano')::boolean, false)
    from jsonb_array_elements(coalesce(p_datos -> 'jugadores', '[]'::jsonb)) j
    join sno_personas p on p.id::text = j ->> 'id'
  on conflict do nothing;
  return v_id;
end $$;
revoke all on function public.sno_guardar_partida(uuid, text, text, jsonb) from public, anon;
grant execute on function public.sno_guardar_partida(uuid, text, text, jsonb) to authenticated;

-- Resumen común: partidas del evento + ranking histórico (p_persona null = todos los eventos)
create or replace function public.sno__resumen_juegos(p_evento uuid, p_persona uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  with eventos as (
    select e.id from sno_eventos e
     where p_persona is null or exists (select 1 from sno_invitados i where i.evento_id = e.id and i.persona_id = p_persona)
  ), filas as (
    select pj.*, pa.evento_id from sno_partida_jugadores pj join sno_partidas pa on pa.id = pj.partida_id
     where pa.evento_id in (select id from eventos)
  )
  select jsonb_build_object(
    'noche', coalesce((
      select jsonb_agg(jsonb_build_object('id', pa.id, 'juego', pa.juego, 'creado', pa.created_at, 'detalle', pa.detalle,
        'jugadores', coalesce((select jsonb_agg(jsonb_build_object('id', pj.persona_id, 'nombre', split_part(btrim(pr.nombre), ' ', 1),
                         'puntos', pj.puntos, 'marcador', pj.marcador, 'lugar', pj.lugar, 'gano', pj.gano, 'yo', pj.persona_id = p_persona)
                         order by pj.gano desc, pj.lugar nulls last, pj.marcador desc nulls last, pr.nombre)
                       from sno_partida_jugadores pj join sno_personas pr on pr.id = pj.persona_id
                      where pj.partida_id = pa.id), '[]'::jsonb))
        order by pa.created_at)
        from sno_partidas pa where pa.evento_id = p_evento), '[]'::jsonb),
    'historico', coalesce((
      select jsonb_agg(jsonb_build_object('id', x.persona_id, 'nombre', split_part(btrim(pr.nombre), ' ', 1),
               'puntos', x.puntos, 'victorias', x.victorias, 'partidas', x.partidas, 'noches', x.noches,
               'yo', x.persona_id = p_persona)
             order by x.puntos desc, x.victorias desc, x.partidas, pr.nombre)
        from (select persona_id, sum(puntos)::int puntos, count(*) filter (where gano)::int victorias,
                     count(*)::int partidas, count(distinct evento_id)::int noches
                from filas group by persona_id) x
        join sno_personas pr on pr.id = x.persona_id), '[]'::jsonb),
    'noches', (select count(distinct evento_id) from filas)
  )
$$;
revoke all on function public.sno__resumen_juegos(uuid, uuid) from public, anon, authenticated;

-- Administrador: resumen del evento y ranking de todos los eventos
create or replace function public.sno_resumen_juegos(p_evento uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not sno_es_admin() then raise exception 'sno:solo_admin'; end if;
  return sno__resumen_juegos(p_evento, null);
end $$;
revoke all on function public.sno_resumen_juegos(uuid) from public, anon;
grant execute on function public.sno_resumen_juegos(uuid) to authenticated;

-- Participante (con su enlace): resumen del evento y ranking de los eventos donde está invitado
create or replace function public.sno_mi_resumen_juegos(p_token text, p_evento uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_persona uuid;
begin
  select id into v_persona from sno_personas where token = p_token and activo;
  if v_persona is null then raise exception 'sno:enlace_invalido'; end if;
  if not exists (select 1 from sno_invitados where evento_id = p_evento and persona_id = v_persona) then raise exception 'sno:no_invitado'; end if;
  return sno__resumen_juegos(p_evento, v_persona);
end $$;
grant execute on function public.sno_mi_resumen_juegos(text, uuid) to anon, authenticated;

notify pgrst, 'reload schema';
