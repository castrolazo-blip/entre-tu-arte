import { useEffect, useReducer, useRef } from 'react'
import { useCanalJuego, usePantallaEncendida } from './canal.js'

// Base común de los anfitriones: estado guardado en el teléfono, canal en vivo y relojes.
// manejar: { publico(g), hola({id,nombre}), accion(datos), reanudar() }
export function useAnfitrion(ev, clave, inicial, manejar) {
  const g = useRef(null)
  if (!g.current) {
    try { const x = JSON.parse(localStorage.getItem(clave)); g.current = x?.fase ? x : structuredClone(inicial) }
    catch { g.current = structuredClone(inicial) }
  }
  const [, render] = useReducer(x => x + 1, 0)
  const relojes = useRef({})
  const m = useRef(manejar)
  m.current = manejar

  const canal = useCanalJuego(ev.id, {
    conectado: () => emitir(),
    pedir: () => emitir(),
    hola: d => { if (d.id) { m.current.hola(d); listo() } },
    accion: d => m.current.accion(d),
  })
  function guardar() { try { localStorage.setItem(clave, JSON.stringify(g.current)) } catch { /* sin memoria */ } }
  function emitir() { canal.enviar('estado', m.current.publico(g.current)) }
  function listo() { guardar(); render(); emitir() }
  function cambiar(fn) { fn(g.current); listo() }
  function reloj(nombre, ms, fn) { clearTimeout(relojes.current[nombre]); relojes.current[nombre] = setTimeout(fn, Math.max(0, ms)) }
  function limpiar() { for (const t of Object.values(relojes.current)) clearTimeout(t); relojes.current = {} }

  useEffect(() => {
    m.current.reanudar?.()
    return limpiar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Pantalla encendida mientras se juega: si se bloquea, el juego se congela
  usePantallaEncendida(!['config', 'fin'].includes(g.current.fase))
  return { g, s: g.current, listo, cambiar, reloj, limpiar, canal }
}

export const primerNombre = s => (s || '').trim().split(/\s+/)[0] || 'Alguien'
