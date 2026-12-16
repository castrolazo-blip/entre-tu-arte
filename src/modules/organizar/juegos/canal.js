import { useEffect, useRef, useState } from 'react'
import { supabase } from '../../../lib/supabase.js'

// Canal en tiempo real del evento para los juegos (Supabase Realtime · broadcast, sin tablas).
// El anfitrión manda el estado; invitados y TV escuchan y mandan avisos («hola», «bingo», «pedir»).
// handlers: { evento: fn(payload) }. Devuelve { enviar(evento, payload), conectado }.
export function useCanalJuego(eventoId, handlers) {
  const ref = useRef(handlers)
  ref.current = handlers
  const canal = useRef(null)
  const [conectado, setConectado] = useState(false)

  useEffect(() => {
    if (!eventoId) return
    const ch = supabase.channel(`sno-juego-${eventoId}`, { config: { broadcast: { self: false } } })
    for (const ev of ['estado', 'hola', 'bingo', 'pedir', 'aviso', 'accion']) {
      ch.on('broadcast', { event: ev }, ({ payload }) => ref.current[ev]?.(payload || {}))
    }
    ch.subscribe(s => {
      const ok = s === 'SUBSCRIBED'
      setConectado(ok)
      if (ok) ref.current.conectado?.()
    })
    canal.current = ch
    return () => { canal.current = null; supabase.removeChannel(ch) }
  }, [eventoId])

  const enviar = (evento, payload) => canal.current?.send({ type: 'broadcast', event: evento, payload })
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
