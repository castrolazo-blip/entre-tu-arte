-- ════════════════════════════════════════════════════════════════════════════
-- Si nos organizamos! · Amigo secreto: revisar (y arreglar) que todos den y reciban
--
-- Después de sacar o agregar gente, el organizador puede comprobar que cada participante
-- le regala a alguien y que alguien le regala a cada uno. NUNCA muestra las parejas:
-- solo los nombres de quien quedó sin dar o sin recibir (si pasara).
-- «Arreglar» une los cabos sueltos con el mínimo de cambios; quien cambia de amigo
-- vuelve a «No ha visto» para avisarle.
--
-- Requiere 20261113000000_amigo_secreto y 20261126000000_amigo_sin_resortear.
-- Se puede ejecutar más de una vez.
-- ════════════════════════════════════════════════════════════════════════════

create or replace function public.sno__revisar_amigo(p_sorteo uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'estado', s.estado,
    'participantes', (select count(*) from sno_sorteo_participantes where sorteo_id = s.id),
    'parejas', (select count(*) from sno_sorteo_asignaciones where sorteo_id = s.id),
    'sin_dar', coalesce((select jsonb_agg(pr.nombre order by pr.nombre) from sno_sorteo_participantes sp join sno_personas pr on pr.id = sp.persona_id
                          where sp.sorteo_id = s.id and not exists (select 1 from sno_sorteo_asignaciones a where a.sorteo_id = s.id and a.persona_id = sp.persona_id)), '[]'::jsonb),
    'sin_recibir', coalesce((select jsonb_agg(pr.nombre order by pr.nombre) from sno_sorteo_participantes sp join sno_personas pr on pr.id = sp.persona_id
                          where sp.sorteo_id = s.id and not exists (select 1 from sno_sorteo_asignaciones a where a.sorteo_id = s.id and a.regala_a = sp.persona_id)), '[]'::jsonb))
  from sno_sorteos s where s.id = p_sorteo
$$;

create or replace function public.sno_revisar_amigo(p_sorteo uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not sno_es_admin() then raise exception 'sno:sin_permiso'; end if;
  return sno__revisar_amigo(p_sorteo);
end $$;

create or replace function public.sno_arreglar_amigo(p_sorteo uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_da uuid; v_recibe uuid; v_a uuid; v_b uuid; v_vueltas int := 0;
begin
  if not sno_es_admin() then raise exception 'sno:sin_permiso'; end if;
  if not exists (select 1 from sno_sorteos where id = p_sorteo and estado = 'sorteado') then
    return sno__revisar_amigo(p_sorteo);
  end if;
  loop
    v_vueltas := v_vueltas + 1;
    exit when v_vueltas > 200;
    -- alguien que no le regala a nadie
    select sp.persona_id into v_da from sno_sorteo_participantes sp
     where sp.sorteo_id = p_sorteo and not exists (select 1 from sno_sorteo_asignaciones a where a.sorteo_id = p_sorteo and a.persona_id = sp.persona_id)
     order by random() limit 1;
    exit when v_da is null;
    -- alguien a quien nadie le regala (que no sea él mismo)
    select sp.persona_id into v_recibe from sno_sorteo_participantes sp
     where sp.sorteo_id = p_sorteo and sp.persona_id <> v_da
       and not exists (select 1 from sno_sorteo_asignaciones a where a.sorteo_id = p_sorteo and a.regala_a = sp.persona_id)
     order by random() limit 1;
    if v_recibe is not null then
      insert into sno_sorteo_asignaciones (sorteo_id, persona_id, regala_a) values (p_sorteo, v_da, v_recibe);
      update sno_sorteo_participantes set visto_en = null where sorteo_id = p_sorteo and persona_id = v_da;
    else
      -- Solo falta él mismo: se mete en el círculo entre A y B (A → él → B)
      select persona_id, regala_a into v_a, v_b from sno_sorteo_asignaciones
       where sorteo_id = p_sorteo and persona_id <> v_da and regala_a <> v_da order by random() limit 1;
      exit when v_a is null;
      update sno_sorteo_asignaciones set regala_a = v_da where sorteo_id = p_sorteo and persona_id = v_a;
      insert into sno_sorteo_asignaciones (sorteo_id, persona_id, regala_a) values (p_sorteo, v_da, v_b);
      update sno_sorteo_participantes set visto_en = null where sorteo_id = p_sorteo and persona_id in (v_a, v_da);
    end if;
  end loop;
  return sno__revisar_amigo(p_sorteo);
end $$;

revoke all on function public.sno__revisar_amigo(uuid) from public, anon, authenticated;
revoke all on function public.sno_revisar_amigo(uuid) from public, anon;
revoke all on function public.sno_arreglar_amigo(uuid) from public, anon;
grant execute on function public.sno_revisar_amigo(uuid) to authenticated;
grant execute on function public.sno_arreglar_amigo(uuid) to authenticated;

notify pgrst, 'reload schema';
