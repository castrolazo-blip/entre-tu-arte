-- ════════════════════════════════════════════════════════════════════════════
-- Si nos organizamos! · Álbum: las fotos subidas de la galería no tienen límite
--
-- El límite por persona (fotos_max) queda solo para las tomas con la cámara de la app.
-- Las fotos subidas de la galería se guardan como eventos/<evento>/g-<uuid>.jpg y no cuentan
-- para ese límite (tope de seguridad: 300 por persona y evento, contra abusos).
-- Se puede ejecutar más de una vez.
-- ════════════════════════════════════════════════════════════════════════════

create or replace function public.sno_registrar_foto(p_token text, p_evento uuid, p_ruta text) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare v_persona uuid; v_max int; v_id uuid; v_galeria boolean := p_ruta ~ '/g-[^/]*$';
begin
  select id into v_persona from sno_personas where token = p_token and activo;
  if v_persona is null then raise exception 'sno:enlace_invalido'; end if;
  if not exists (select 1 from sno_invitados where evento_id = p_evento and persona_id = v_persona) then raise exception 'sno:no_invitado'; end if;
  select fotos_max into v_max from sno_eventos where id = p_evento and estado <> 'cancelado';
  if v_max is null then raise exception 'sno:album_cerrado'; end if;
  if v_galeria then
    if (select count(*) from sno_fotos where evento_id = p_evento and persona_id = v_persona and ruta ~ '/g-[^/]*$') >= 300 then raise exception 'sno:fotos_completas'; end if;
  elsif (select count(*) from sno_fotos where evento_id = p_evento and persona_id = v_persona and ruta !~ '/g-[^/]*$') >= v_max then
    raise exception 'sno:fotos_completas';
  end if;
  if p_ruta !~ ('^eventos/' || p_evento::text || '/(g-)?[0-9a-f-]{36}\.(jpg|png|webp)$') then raise exception 'sno:foto_invalida'; end if;
  if not exists (select 1 from storage.objects where bucket_id = 'sno-fotos' and name = p_ruta and created_at > now() - interval '6 hours') then
    raise exception 'sno:foto_invalida';
  end if;
  insert into sno_fotos (evento_id, persona_id, ruta) values (p_evento, v_persona, p_ruta) returning id into v_id;
  update sno_personas set actualizado_en = now() where id = v_persona;
  return v_id;
end $$;
