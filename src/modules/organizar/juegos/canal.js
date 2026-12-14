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

export function hablar(texto, tipo = 'mujer') {
  const s = window.speechSynthesis
  if (!s || tipo === 'no') return
  const voces = s.getVoices().filter(v => v.lang?.toLowerCase().startsWith('es'))
  const buscada = tipo === 'hombre' ? HOMBRE : MUJER
  const contraria = tipo === 'hombre' ? MUJER : HOMBRE
  const voz = voces.find(v => buscada.test(v.name) && !(tipo === 'mujer' && /\bmale\b/i.test(v.name)))
    || voces.find(v => !contraria.test(v.name)) || voces[0]
  const u = new SpeechSynthesisUtterance(texto)
  u.lang = voz?.lang || 'es-ES'
  if (voz) u.voice = voz
  // Si no hay una voz del tipo pedido, se ajusta el tono
  u.pitch = voz && buscada.test(voz.name) ? 1 : tipo === 'hombre' ? 0.7 : 1.25
  u.rate = 0.95
  s.cancel()
  s.speak(u)
}
export const textoBola = n => `${HABLADA['BINGO'[Math.floor((n - 1) / 15)]]}, ${n}`
