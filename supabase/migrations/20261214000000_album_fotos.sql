-- ════════════════════════════════════════════════════════════════════════════
-- Si nos organizamos! · Álbum de fotos compartido dentro de cada evento
--
-- El administrador activa el álbum y elige cuántas fotos puede subir cada invitado (fotos_max).
-- Los invitados (sin cuenta) suben desde su enlace a un almacenamiento público propio
-- («sno-fotos»), solo a eventos con álbum activo, solo imágenes de hasta 6 MB. La función
-- sno_registrar_foto valida que la persona esté invitada y no pase del máximo.
-- Todos los invitados del evento ven el álbum con el primer nombre de quien subió cada foto.
--
-- Requiere 20261112000000 … 20261116000000. Se puede ejecutar más de una vez.
-- ════════════════════════════════════════════════════════════════════════════

alter table public.sno_eventos add column if not exists fotos_max int;
alter table public.sno_eventos drop constraint if exists sno_eventos_fotos_max_check;
alter table public.sno_eventos add constraint sno_eventos_fotos_max_check check (fotos_max is null or fotos_max between 1 and 50);

create table if not exists public.sno_fotos (
  id         uuid primary key default gen_random_uuid(),
  evento_id  uuid not null references public.sno_eventos(id) on delete cascade,
  persona_id uuid not null references public.sno_personas(id) on delete cascade,
  ruta       text not null unique,
  created_at timestamptz not null default now()
);
create index if not exists sno_fotos_evento_idx on public.sno_fotos (evento_id, created_at desc);

alter table public.sno_fotos enable row level security;
drop policy if exists sno_fotos_admin on public.sno_fotos;
create policy sno_fotos_admin on public.sno_fotos for all
  using (public.sno_es_admin()) with check (public.sno_es_admin());

-- ¿El evento tiene el álbum abierto? (lo usa la regla de subida; el público no puede leer sno_eventos)
create or replace function public.sno_album_abierto(p_evento text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from sno_eventos where id::text = p_evento and fotos_max is not null and estado <> 'cancelado')
$$;
grant execute on function public.sno_album_abierto(text) to anon, authenticated;

-- Almacenamiento público para las fotos (solo imágenes, máx. 6 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sno-fotos', 'sno-fotos', true, 6291456, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists sno_fotos_subir on storage.objects;
drop policy if exists sno_fotos_borrar on storage.objects;
-- Cualquiera con su enlace puede SUBIR a eventos/<evento con álbum abierto>/…; nadie del público borra
create policy sno_fotos_subir on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'sno-fotos' and (storage.foldername(name))[1] = 'eventos'
              and public.sno_album_abierto((storage.foldername(name))[2]));
create policy sno_fotos_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'sno-fotos' and public.sno_es_admin());

-- Participante: registra una foto ya subida (valida invitación, máximo y que el archivo exista)
create or replace function public.sno_registrar_foto(p_token text, p_evento uuid, p_ruta text) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare v_persona uuid; v_max int; v_id uuid;
begin
  select id into v_persona from sno_personas where token = p_token and activo;
  if v_persona is null then raise exception 'sno:enlace_invalido'; end if;
  if not exists (select 1 from sno_invitados where evento_id = p_evento and persona_id = v_persona) then raise exception 'sno:no_invitado'; end if;
  select fotos_max into v_max from sno_eventos where id = p_evento and estado <> 'cancelado';
  if v_max is null then raise exception 'sno:album_cerrado'; end if;
  if (select count(*) from sno_fotos where evento_id = p_evento and persona_id = v_persona) >= v_max then raise exception 'sno:fotos_completas'; end if;
  if p_ruta !~ ('^eventos/' || p_evento::text || '/[0-9a-f-]{36}\.(jpg|png|webp)$') then raise exception 'sno:foto_invalida'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'sno-fotos' and name = p_ruta and created_at > now() - interval '6 hours') then
    raise exception 'sno:foto_invalida';
  end if;
  insert into sno_fotos (evento_id, persona_id, ruta) values (p_evento, v_persona, p_ruta) returning id into v_id;
  update sno_personas set actualizado_en = now() where id = v_persona;
  return v_id;
end $$;

-- Participante: quita una foto suya del álbum
create or replace function public.sno_quitar_mi_foto(p_token text, p_foto uuid) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare v_persona uuid;
begin
  select id into v_persona from sno_personas where token = p_token and activo;
  if v_persona is null then raise exception 'sno:enlace_invalido'; end if;
  delete from sno_fotos where id = p_foto and persona_id = v_persona;
  return found;
end $$;

-- La agenda incluye el álbum de cada evento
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

revoke all on function public.sno_registrar_foto(text, uuid, text) from public;
revoke all on function public.sno_quitar_mi_foto(text, uuid) from public;
grant execute on function public.sno_registrar_foto(text, uuid, text) to anon, authenticated;
grant execute on function public.sno_quitar_mi_foto(text, uuid) to anon, authenticated;
grant execute on function public.sno_agenda(text) to anon, authenticated;

notify pgrst, 'reload schema';
