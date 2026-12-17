import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../../lib/supabase.js'

// Canal en tiempo real del evento para los juegos (Supabase Realtime · broadcast, sin tablas).
// El anfitrión manda el estado; invitados y TV escuchan y mandan avisos («hola», «bingo», «pedir»).
// handlers: { evento: fn(payload) }. Devuelve { enviar(evento, payload), conectado }.
// Nombre de la fiesta que el panel le manda a la TV junto con cada estado (para la pantalla de bienvenida)
const titulos = {}
export const ponerTituloEvento = (eventoId, titulo) => { if (eventoId) titulos[eventoId] = titulo || '' }

export function useCanalJuego(eventoId, handlers) {
  const ref = useRef(handlers)
  ref.current = handlers
  const canal = useRef(null)
  const [conectado, setConectado] = useState(false)
  // Al volver a la pantalla (el teléfono estuvo bloqueado o en otra app) la conexión puede quedar muerta:
  // se rehace el canal. También si se cae y no vuelve sola en unos segundos.
  const [vuelta, setVuelta] = useState(0)
  useEffect(() => {
    let oculto = 0
    const ver = () => {
      if (document.hidden) { oculto = Date.now(); return }
      if (oculto && Date.now() - oculto > 3000) setVuelta(v => v + 1)
      oculto = 0
    }
    const online = () => setVuelta(v => v + 1)
    document.addEventListener('visibilitychange', ver)
    window.addEventListener('online', online)
    return () => { document.removeEventListener('visibilitychange', ver); window.removeEventListener('online', online) }
  }, [])

  useEffect(() => {
    if (!eventoId) return
    let reintento = null
    const ch = supabase.channel(`sno-juego-${eventoId}`, { config: { broadcast: { self: false } } })
    for (const ev of ['estado', 'hola', 'bingo', 'pedir', 'aviso', 'accion']) {
      ch.on('broadcast', { event: ev }, ({ payload }) => ref.current[ev]?.(payload || {}))
    }
    ch.subscribe(s => {
      const ok = s === 'SUBSCRIBED'
      setConectado(ok)
      clearTimeout(reintento)
      if (ok) ref.current.conectado?.()
      else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT' || s === 'CLOSED') reintento = setTimeout(() => setVuelta(v => v + 1), 4000)
    })
    canal.current = ch
    return () => { clearTimeout(reintento); canal.current = null; supabase.removeChannel(ch) }
  }, [eventoId, vuelta])

  const enviar = (evento, payload) => canal.current?.send({ type: 'broadcast', event: evento,
    payload: evento === 'estado' && titulos[eventoId] ? { ...payload, evento: titulos[eventoId] } : payload })
  return { enviar, conectado }
}

// Voz del cantor (del navegador). tipo: 'mujer' | 'hombre'
const HABLADA = { B: 'be', I: 'i', N: 'ene', G: 'ge', O: 'o' }
const MUJER = /(female|mujer|paulina|monica|mónica|helena|sabina|laura|lucia|lucía|elvira|dalia|marisol|esperanza|paloma|isabela|camila|francisca|soledad|google español)/i
const HOMBRE = /(male|hombre|jorge|diego|juan|pablo|carlos|alvaro|álvaro|enrique|raul|raúl|jose|josé|andres|andrés|gerardo|tomas|tomás)/i

// Calidad de una voz: las «naturales» (Edge, Chrome en línea, iPhone mejoradas) suenan mucho menos robóticas
const NATURAL = /(natural|neural|online|premium|enhanced|mejorada|wavenet|siri)/i
function puntaje(v) {
  let p = 0
  if (NATURAL.test(v.name)) p += 50
  if (/google/i.test(v.name)) p += 20
  if (/es[-_](MX|US|419|SV|GT|HN|CO|AR|CL|PE)/i.test(v.lang)) p += 10
  if (/compact|eloquence|espeak/i.test(v.name)) p -= 40
  return p
}
export function vocesEs() {
  const s = window.speechSynthesis
  if (!s) return []
  return s.getVoices().filter(v => v.lang?.toLowerCase().startsWith('es')).sort((a, b) => puntaje(b) - puntaje(a))
}
// La voz que eligió este aparato (cada teléfono o tele tiene voces distintas)
const CLAVE_VOZ = 'sno-voz-elegida'
export const vozElegida = () => { try { return localStorage.getItem(CLAVE_VOZ) || '' } catch { return '' } }
export const elegirVoz = nombre => { try { if (nombre) localStorage.setItem(CLAVE_VOZ, nombre); else localStorage.removeItem(CLAVE_VOZ) } catch { /* sin memoria */ } }

export function hablar(texto, tipo = 'mujer') {
  const s = window.speechSynthesis
  if (!s || tipo === 'no') return
  const voces = vocesEs()
  const buscada = tipo === 'hombre' ? HOMBRE : MUJER
  const contraria = tipo === 'hombre' ? MUJER : HOMBRE
  const propia = vozElegida()
  // Primero la elegida en este aparato; si no, la más natural del tipo pedido
  const voz = (propia && voces.find(v => v.name === propia))
    || voces.find(v => buscada.test(v.name) && !(tipo === 'mujer' && /\bmale\b/i.test(v.name)) && puntaje(v) >= 20)
    || voces.find(v => puntaje(v) >= 20 && !contraria.test(v.name))
    || voces.find(v => buscada.test(v.name))
    || voces.find(v => !contraria.test(v.name)) || voces[0]
  const u = new SpeechSynthesisUtterance(texto)
  u.lang = voz?.lang || 'es-MX'
  if (voz) u.voice = voz
  // Tono natural: forzar el tono es lo que más la hace sonar a robot
  u.pitch = 1
  u.rate = NATURAL.test(voz?.name || '') ? 1 : 0.95
  s.cancel()
  s.speak(u)
}
export const textoBola = n => `${HABLADA['BINGO'[Math.floor((n - 1) / 15)]]}, ${n}`

// ── Conectar la tele con un código (como Netflix): la tele abre entretuarte.com/tv, muestra 4 números
// y el anfitrión los escribe en su teléfono. Así nadie tiene que escribir el enlace largo con el control.
const codigoNuevo = () => { const r = new Uint32Array(1); crypto.getRandomValues(r); return String(1000 + (r[0] % 9000)) }

// En la tele: muestra el código y espera que el anfitrión le mande el evento
export function useCodigoTv(activo, alConectar) {
  const [codigo, setCodigo] = useState(null)
  const ref = useRef(alConectar)
  ref.current = alConectar
  useEffect(() => {
    if (!activo) return
    const c = codigoNuevo()
    setCodigo(c)
    const ch = supabase.channel(`sno-tv-${c}`, { config: { broadcast: { self: false } } })
    ch.on('broadcast', { event: 'conectar' }, ({ payload }) => {
      if (!payload?.e) return
      ch.send({ type: 'broadcast', event: 'listo', payload: {} })
      setTimeout(() => ref.current(payload.e, payload.t), 300)
    })
    ch.subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [activo])
  return codigo
}

// En el teléfono del anfitrión: le manda el evento a la tele del código. true si la tele contestó.
export function conectarTv(codigo, eventoId, titulo = '') {
  return new Promise(resolve => {
    const ch = supabase.channel(`sno-tv-${codigo}`, { config: { broadcast: { self: false } } })
    let listo = false, intervalo = null
    const fin = ok => { if (listo) return; listo = true; clearInterval(intervalo); clearTimeout(t); supabase.removeChannel(ch); resolve(ok) }
    const t = setTimeout(() => fin(false), 8000)
    ch.on('broadcast', { event: 'listo' }, () => fin(true))
    ch.subscribe(s => {
      if (s !== 'SUBSCRIBED') return
      const mandar = () => ch.send({ type: 'broadcast', event: 'conectar', payload: { e: eventoId, t: titulo } })
      mandar(); intervalo = setInterval(mandar, 1500)
    })
  })
}

// Mantiene encendida la pantalla del anfitrión mientras hay partida: si se bloquea, el navegador
// congela la página y los turnos dejan de avanzar hasta que la vuelvan a abrir.
export function usePantallaEncendida(activo) {
  useEffect(() => {
    if (!activo || !navigator.wakeLock) return
    let bloqueo = null, vivo = true
    const pedir = async () => {
      if (document.hidden || !vivo) return
      try { bloqueo = await navigator.wakeLock.request('screen') } catch { /* sin permiso o sin batería */ }
    }
    pedir()
    document.addEventListener('visibilitychange', pedir)
    return () => { vivo = false; document.removeEventListener('visibilitychange', pedir); bloqueo?.release?.().catch(() => {}) }
  }, [activo])
}
