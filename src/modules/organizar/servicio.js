import { supabase, BUCKET } from '../../lib/supabase.js'
import { rutaFoto } from './FotoEvento.jsx'

// ── Mensajes de error comprensibles ──────────────────────────────────────────
const ERRORES = {
  enlace_invalido: 'Este enlace ya no es válido. Pedile al organizador uno nuevo.',
  fecha_invalida: 'Esa fecha ya pasó o está demasiado lejos.',
  horas_invalidas: 'La hora final debe ser después de la inicial.',
  demasiados_bloqueos: 'Tenés demasiadas fechas marcadas.',
  evento_no_disponible: 'Este evento ya no está recibiendo disponibilidad.',
  no_invitado: 'No estás en la lista de invitados de este evento.',
  votacion_cerrada: 'La votación ya está cerrada.',
  opcion_invalida: 'Esa fecha no está entre las opciones.',
  pocas_opciones: 'Elegí al menos 2 fechas para votar (o confirmá una directamente).',
  fecha_fuera_del_evento: 'Esa fecha no pertenece al evento.',
  sin_permiso: 'Tu cuenta no es administradora de Si nos organizamos!',
  pocos_participantes: 'Se necesitan al menos 3 participantes para sortear.',
  sin_sorteo: 'El sorteo todavía no se ha hecho (o se volvió a armar). Esperá el aviso del organizador.',
  deseo_largo: 'La lista de deseos puede tener hasta 500 caracteres.',
  encargo_lleno: 'Ya está cubierto: alguien más lo tomó. Elegí otra cosa.',
  monto_invalido: 'Revisá el monto: debe ser un número positivo.',
  album_cerrado: 'El álbum de este evento no está abierto.',
  fotos_completas: 'Ya subiste el máximo de fotos para este evento.',
  foto_invalida: 'No se pudo guardar la foto. Intentá de nuevo.',
  no_es_responsable: 'Solo quien lleva esa cosa puede anotar su gasto.',
}
export function mensajeError(e, porDefecto = 'Algo salió mal. Revisá tu conexión e intentá de nuevo.') {
  const m = String(e?.message || '')
  const clave = m.match(/sno:([a-z_]+)/)?.[1]
  if (clave && ERRORES[clave]) return ERRORES[clave]
  if (/timeout|fetch|network/i.test(m)) return 'Sin conexión. Intentá de nuevo en un momento.'
  return porDefecto
}

async function rpc(nombre, params) {
  const { data, error } = await supabase.rpc(nombre, params)
  if (error) throw error
  return data
}

// ── Participante (con su enlace) ─────────────────────────────────────────────
export const agenda = token => rpc('sno_agenda', { p_token: token })
export const bloquear = (token, fecha, desde = null, hasta = null) =>
  rpc('sno_bloquear', { p_token: token, p_fecha: fecha, p_desde: desde, p_hasta: hasta })
export const desbloquear = (token, ids) => rpc('sno_desbloquear', { p_token: token, p_ids: ids })
export const marcarListo = (token, evento) => rpc('sno_listo', { p_token: token, p_evento: evento })
export const votar = (token, evento, fecha) => rpc('sno_votar', { p_token: token, p_evento: evento, p_fecha: fecha })

// ── Administrador ────────────────────────────────────────────────────────────
export async function esAdmin(userId) {
  const { data, error } = await supabase.from('sno_admins').select('user_id').eq('user_id', userId).maybeSingle()
  if (error) throw error
  return !!data
}

export async function listarEventos() {
  const [{ data, error }, tablero] = await Promise.all([
    supabase.from('sno_eventos').select('*').order('created_at', { ascending: false }),
    rpc('sno_tablero'),
  ])
  if (error) throw error
  const cuentas = Object.fromEntries((tablero || []).map(t => [t.id, t]))
  return data.map(e => ({ ...e, ...(cuentas[e.id] || { invitados: 0, respondieron: 0, votaron: 0 }), id: e.id }))
}

export async function cargarEvento(id) {
  const [{ data, error }, resultados] = await Promise.all([
    supabase.from('sno_eventos').select('*').eq('id', id).single(),
    rpc('sno_resultados', { p_evento: id }),
  ])
  if (error) throw error
  return { evento: data, ...resultados }
}

export async function invitadosDe(id) {
  const { data, error } = await supabase.from('sno_invitados').select('persona_id').eq('evento_id', id)
  if (error) throw error
  return data.map(x => x.persona_id)
}

export async function guardarEvento(datos, invitados, id = null) {
  let evento
  if (id) {
    const { data, error } = await supabase.from('sno_eventos').update(datos).eq('id', id).select().single()
    if (error) throw error
    evento = data
  } else {
    const { data, error } = await supabase.from('sno_eventos').insert(datos).select().single()
    if (error) throw error
    evento = data
  }
  const actuales = id ? await invitadosDe(id) : []
  const nuevos = invitados.filter(p => !actuales.includes(p))
  const quitar = actuales.filter(p => !invitados.includes(p))
  if (nuevos.length) {
    const { error } = await supabase.from('sno_invitados').insert(nuevos.map(persona_id => ({ evento_id: evento.id, persona_id })))
    if (error) throw error
  }
  if (quitar.length) {
    const { error } = await supabase.from('sno_invitados').delete().eq('evento_id', evento.id).in('persona_id', quitar)
    if (error) throw error
  }
  return evento
}

export async function actualizarEvento(id, cambios) {
  const { data, error } = await supabase.from('sno_eventos').update(cambios).eq('id', id).select().single()
  if (error) throw error
  return data
}

export async function borrarEvento(id) {
  const { error } = await supabase.from('sno_eventos').delete().eq('id', id)
  if (error) throw error
}

export const abrirVotacion = (id, opciones) => rpc('sno_abrir_votacion', { p_evento: id, p_opciones: opciones })

export async function listarPersonas() {
  const { data, error } = await supabase.from('sno_personas').select('*').order('nombre')
  if (error) throw error
  return data
}

export async function guardarPersona(datos, id = null) {
  const q = id ? supabase.from('sno_personas').update(datos).eq('id', id) : supabase.from('sno_personas').insert(datos)
  const { data, error } = await q.select().single()
  if (error) throw error
  return data
}

export async function borrarPersona(id) {
  const { error } = await supabase.from('sno_personas').delete().eq('id', id)
  if (error) throw error
}

export const nuevoEnlace = id => rpc('sno_nuevo_enlace', { p_persona: id })

// ── Amigo secreto ────────────────────────────────────────────────────────────
export const verAmigo = (token, sorteo) => rpc('sno_ver_amigo', { p_token: token, p_sorteo: sorteo })
// Lista de deseos de UN amigo secreto (cada sorteo tiene la suya)
export const guardarDeseo = (token, deseo, sorteo) => rpc('sno_mi_deseo', { p_token: token, p_deseo: deseo, p_sorteo: sorteo })
export const sortear = id => rpc('sno_sortear', { p_sorteo: id })
export const revisarAmigo = id => rpc('sno_revisar_amigo', { p_sorteo: id })
export const arreglarAmigo = id => rpc('sno_arreglar_amigo', { p_sorteo: id })

export const activarAmigo = (evento, { monto, fecha, mensaje } = {}) =>
  rpc('sno_activar_amigo', { p_evento: evento, p_monto: monto || null, p_fecha: fecha || null, p_mensaje: mensaje || null })

// Amigo secreto de un evento (o null si no está activado). Nunca trae quién le regala a quién.
export async function amigoDeEvento(eventoId) {
  const { data, error } = await supabase.from('sno_sorteos')
    .select('*, sno_sorteo_participantes(persona_id, visto_en, deseo, sno_personas(id, nombre, telefono, token, activo))')
    .eq('evento_id', eventoId).maybeSingle()
  if (error) throw error
  if (!data) return null
  const participantes = (data.sno_sorteo_participantes || [])
    .map(p => ({ ...p.sno_personas, deseo: undefined, persona_id: p.persona_id, visto_en: p.visto_en, tiene_deseo: !!p.deseo }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre))
  return { ...data, sno_sorteo_participantes: undefined, participantes }
}

export async function actualizarSorteo(id, cambios) {
  const { error } = await supabase.from('sno_sorteos').update(cambios).eq('id', id)
  if (error) throw error
}

// Sacar o volver a meter a alguien del amigo secreto (sigue invitado al evento).
// Si ya se sorteó, la base ajusta el círculo sin volver a sortear a todos.
export async function sacarDelAmigo(sorteoId, personaId) {
  const { error } = await supabase.from('sno_sorteo_participantes').delete().eq('sorteo_id', sorteoId).eq('persona_id', personaId)
  if (error) throw error
}
export async function agregarAlAmigo(sorteoId, personaId) {
  const { error } = await supabase.from('sno_sorteo_participantes').insert({ sorteo_id: sorteoId, persona_id: personaId })
  if (error) throw error
}

export async function borrarSorteo(id) {
  const { error } = await supabase.from('sno_sorteos').delete().eq('id', id)
  if (error) throw error
}

// ── Encargados («quién lleva qué») ───────────────────────────────────────────
export const tomarEncargo = (token, encargo) => rpc('sno_tomar_encargo', { p_token: token, p_encargo: encargo })
export const soltarEncargo = (token, encargo) => rpc('sno_soltar_encargo', { p_token: token, p_encargo: encargo })

export async function encargosDe(eventoId) {
  const { data, error } = await supabase.from('sno_encargos')
    .select('*, sno_encargo_responsables(persona_id, created_at, gasto), sno_encargo_exentos(persona_id)').eq('evento_id', eventoId)
    .order('orden').order('created_at')
  if (error) throw error
  return data.map(e => {
    const rs = [...(e.sno_encargo_responsables || [])].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
    return { ...e, responsables: rs.map(r => r.persona_id), gastos: Object.fromEntries(rs.map(r => [r.persona_id, r.gasto])),
      exentos: (e.sno_encargo_exentos || []).map(x => x.persona_id), sno_encargo_responsables: undefined, sno_encargo_exentos: undefined }
  })
}
export async function crearEncargos(eventoId, items) {
  const { error } = await supabase.from('sno_encargos').insert(items.map(x => ({ evento_id: eventoId, ...x })))
  if (error) throw error
}
export async function actualizarEncargo(id, cambios) {
  const { error } = await supabase.from('sno_encargos').update(cambios).eq('id', id)
  if (error) throw error
}
export async function borrarEncargo(id) {
  const { error } = await supabase.from('sno_encargos').delete().eq('id', id)
  if (error) throw error
}
export async function asignarEncargo(encargo, persona) {
  const { error } = await supabase.from('sno_encargo_responsables').insert({ encargo_id: encargo, persona_id: persona })
  if (error) throw error
}
export async function quitarResponsable(encargo, persona) {
  const { error } = await supabase.from('sno_encargo_responsables').delete().eq('encargo_id', encargo).eq('persona_id', persona)
  if (error) throw error
}

// ── ¿Qué comemos? ────────────────────────────────────────────────────────────
export const votarEncuesta = (token, encuesta, opcion) => rpc('sno_votar_encuesta', { p_token: token, p_encuesta: encuesta, p_opcion: opcion })
export const resultadosComida = evento => rpc('sno_resultados_comida', { p_evento: evento })
export async function crearEncuesta(evento, tipo, opciones, resultado = null) {
  const { error } = await supabase.from('sno_encuestas')
    .insert({ evento_id: evento, tipo, opciones, ...(resultado ? { estado: 'cerrada', resultado } : {}) })
  if (error) throw error
}
export async function cerrarEncuesta(id, resultado) {
  const { error } = await supabase.from('sno_encuestas').update({ estado: 'cerrada', resultado }).eq('id', id)
  if (error) throw error
}
export async function reabrirEncuesta(id) {
  const { error } = await supabase.from('sno_encuestas').update({ estado: 'abierta', resultado: null }).eq('id', id)
  if (error) throw error
}
export async function borrarEncuestas(evento, tipos) {
  const { error } = await supabase.from('sno_encuestas').delete().eq('evento_id', evento).in('tipo', tipos)
  if (error) throw error
}

// ── Gastos ───────────────────────────────────────────────────────────────────
export const registrarGasto = (token, encargo, monto) => rpc('sno_registrar_gasto', { p_token: token, p_encargo: encargo, p_monto: monto })
// Sacar (o volver a meter) a alguien de una cosa de la cuenta: ej. no come carne → no paga la carne
export async function cambiarExento(encargo, persona, exento) {
  const t = supabase.from('sno_encargo_exentos')
  const { error } = exento
    ? await t.upsert({ encargo_id: encargo, persona_id: persona }, { onConflict: 'encargo_id,persona_id', ignoreDuplicates: true })
    : await t.delete().eq('encargo_id', encargo).eq('persona_id', persona)
  if (error) throw error
}
export async function anotarGasto(encargo, persona, monto) {
  const { error } = await supabase.from('sno_encargo_responsables').update({ gasto: monto }).eq('encargo_id', encargo).eq('persona_id', persona)
  if (error) throw error
}
export async function pagadores(eventoId) {
  const { data, error } = await supabase.from('sno_invitados').select('persona_id, paga').eq('evento_id', eventoId)
  if (error) throw error
  return Object.fromEntries(data.map(x => [x.persona_id, x.paga !== false]))
}
export async function cambiarPaga(eventoId, persona, paga) {
  const { error } = await supabase.from('sno_invitados').update({ paga }).eq('evento_id', eventoId).eq('persona_id', persona)
  if (error) throw error
}

// ── Rifas (sin tablas nuevas: cada rifa es un encargo especial; ver rifas.js) ──
export async function crearEncargoRifa(eventoId, nombre, detalle) {
  const { data, error } = await supabase.from('sno_encargos').insert({ evento_id: eventoId, nombre, detalle, cupos: 1, orden: 1000 }).select('id').single()
  if (error) throw error
  return data.id
}

// ── Foto del evento (almacenamiento público de la web; misma ruta por evento) ──
async function achicar(file, max = 1600) {
  const img = await createImageBitmap(file)
  const k = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  return new Promise((ok, mal) => c.toBlob(b => (b ? ok(b) : mal(new Error('No se pudo leer la foto'))), 'image/jpeg', 0.84))
}
export async function subirFotoEvento(eventoId, file) {
  const blob = await achicar(file)
  const { error } = await supabase.storage.from(BUCKET).upload(rutaFoto(eventoId), blob, { upsert: true, contentType: 'image/jpeg', cacheControl: '60' })
  if (error) throw error
}
export async function quitarFotoEvento(eventoId) {
  const { error } = await supabase.storage.from(BUCKET).remove([rutaFoto(eventoId)])
  if (error) throw error
}

// ── Álbum de fotos (almacenamiento público «sno-fotos») ──────────────────────
export const BUCKET_FOTOS = 'sno-fotos'
export const urlAlbum = ruta => supabase.storage.from(BUCKET_FOTOS).getPublicUrl(ruta).data.publicUrl

// Invitado: achica, sube y registra la foto tomada con la cámara (la base valida invitación y máximo)
// galeria = true: foto subida del teléfono (ruta g-…); no cuenta para el límite de tomas por persona
export const esDeGaleria = ruta => /\/g-[^/]*$/.test(ruta || '')
export async function subirFotoAlbum(token, eventoId, file, galeria = false) {
  const blob = await achicar(file, 2000)
  const ruta = `eventos/${eventoId}/${galeria ? 'g-' : ''}${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage.from(BUCKET_FOTOS).upload(ruta, blob, { contentType: 'image/jpeg', cacheControl: '31536000' })
  if (error) throw error
  return rpc('sno_registrar_foto', { p_token: token, p_evento: eventoId, p_ruta: ruta })
}
export const quitarMiFoto = (token, foto) => rpc('sno_quitar_mi_foto', { p_token: token, p_foto: foto })
// TV: nombre de la fiesta y fotos del álbum (sin iniciar sesión, con el id del evento)
export const datosTv = eventoId => rpc('sno_tv', { p_evento: eventoId })

// Administrador
export async function fotosDe(eventoId) {
  const { data, error } = await supabase.from('sno_fotos').select('id, ruta, persona_id, created_at').eq('evento_id', eventoId).order('created_at', { ascending: false })
  if (error) throw error
  return data
}
export async function borrarFotoAlbum(foto) {
  const { error } = await supabase.from('sno_fotos').delete().eq('id', foto.id)
  if (error) throw error
  await supabase.storage.from(BUCKET_FOTOS).remove([foto.ruta])
}
// Borra varias fotos de una vez (del álbum y sus archivos, de 100 en 100)
export async function borrarFotosAlbum(fotos) {
  for (let i = 0; i < fotos.length; i += 100) {
    const parte = fotos.slice(i, i + 100)
    const { error } = await supabase.from('sno_fotos').delete().in('id', parte.map(f => f.id))
    if (error) throw error
    await supabase.storage.from(BUCKET_FOTOS).remove(parte.map(f => f.ruta))
  }
}
// Cuánto ocupa el álbum y qué archivos quedaron sueltos (fotos que un invitado borró, subidas a medias)
export const espacioAlbum = eventoId => rpc('sno_album_espacio', { p_evento: eventoId })
export async function borrarArchivosSueltos(rutas) {
  for (let i = 0; i < rutas.length; i += 100) {
    const { error } = await supabase.storage.from(BUCKET_FOTOS).remove(rutas.slice(i, i + 100))
    if (error) throw error
  }
}

// ── Juegos: resumen de la noche y ranking ───────────────────────────────────
export const guardarPartida = (eventoId, juego, clave, datos) =>
  rpc('sno_guardar_partida', { p_evento: eventoId, p_juego: juego, p_clave: String(clave), p_datos: datos })
export const resumenJuegos = eventoId => rpc('sno_resumen_juegos', { p_evento: eventoId })
// Borra partidas guardadas del evento (todas, o solo las ids dadas): salen del ranking de la noche y del histórico
export async function borrarPartidas(eventoId, ids = null) {
  let q = supabase.from('sno_partidas').delete().eq('evento_id', eventoId)
  if (ids) q = q.in('id', ids)
  const { error } = await q
  if (error) throw error
}
export const miResumenJuegos = (token, eventoId) => rpc('sno_mi_resumen_juegos', { p_token: token, p_evento: eventoId })
