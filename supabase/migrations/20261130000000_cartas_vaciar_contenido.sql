-- Cartas con Amor · Vaciar el contenido de un retiro SIN perder las estadísticas
-- Borra el texto de las cartas (cca_contenidos) y el registro de sus archivos (cca_archivos),
-- y quita datos de contacto y huellas técnicas de cada carta. Se CONSERVAN las filas de cca_cartas
-- (pareja, para quién, clasificación, origen, estado, fechas), parejas, remitentes, equipo y gestiones,
-- así que el tablero, el avance y los reportes siguen igual.
-- Los archivos del bucket «cca-cartas» los borra el panel ANTES de llamar a esta función
-- (Supabase no permite borrar archivos desde SQL).
-- Se puede ejecutar de nuevo sin problema.

alter table public.cca_retiros add column if not exists contenido_eliminado_en timestamptz;

create or replace function public.cca_vaciar_contenido(p_retiro uuid)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_textos int; v_archivos int; v_cartas int;
begin
  if not public.cca_es_admin() then raise exception 'Solo un administrador puede vaciar el contenido'; end if;

  delete from cca_contenidos t using cca_cartas c where c.id = t.carta_id and c.retiro_id = p_retiro;
  get diagnostics v_textos = row_count;
  delete from cca_archivos a using cca_cartas c where c.id = a.carta_id and c.retiro_id = p_retiro;
  get diagnostics v_archivos = row_count;
  update cca_cartas set remitente_contacto = null, huella = null, ip_hash = null
   where retiro_id = p_retiro and (remitente_contacto is not null or huella is not null or ip_hash is not null);
  select count(*) into v_cartas from cca_cartas where retiro_id = p_retiro;

  update cca_retiros set estado = 'archivado', contenido_eliminado_en = now() where id = p_retiro;
  insert into cca_auditoria (retiro_id, usuario_id, entidad, entidad_id, accion, datos)
  values (p_retiro, auth.uid(), 'retiros', p_retiro, 'vaciar_contenido',
          jsonb_build_object('textos', v_textos, 'archivos', v_archivos, 'cartas_conservadas', v_cartas));

  return jsonb_build_object('textos', v_textos, 'archivos', v_archivos, 'cartas_conservadas', v_cartas);
end $$;

revoke all on function public.cca_vaciar_contenido(uuid) from public, anon;
grant execute on function public.cca_vaciar_contenido(uuid) to authenticated;

notify pgrst, 'reload schema';
