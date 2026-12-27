import { useEffect } from 'react'
import toast from 'react-hot-toast'
import { guardarPartida } from '../servicio.js'
import { esBot } from './bots.js'
import { modo } from './bingo.js'
import { categoria } from './marcas.js'
import { categoriaRapido } from './rapido.js'
import { categoriaTrivia, ordenTrivia } from './trivia.js'
import { nombreCategoria } from './stop.js'

// Cada partida terminada se guarda una vez para el resumen de la noche y el ranking.
// Las partidas con bots (modo prueba) no cuentan.

const PODIO = [5, 3, 1]
export const EVENTO_GUARDADA = 'sno-partida-guardada'
const claveLocal = id => `sno-registradas-${id}`
const leer = id => { try { return JSON.parse(localStorage.getItem(claveLocal(id))) || [] } catch { return [] } }
const enVuelo = new Set()
let avisado = false

// Lugares con empates (mismo marcador = mismo lugar)
function lugares(ids, valor) {
  const orden = [...ids].sort((a, b) => valor(b) - valor(a))
  const r = {}
  orden.forEach((id, i) => { r[id] = i > 0 && valor(id) === valor(orden[i - 1]) ? r[orden[i - 1]] : i + 1 })
  return r
}

export function armarPartida(s) {
  const nom = id => s.jugadores?.[id]?.nombre || 'Alguien'
  if (s.juego === 'bingo' || !s.juego) {
    if (!s.ganador) return null
    const ids = Object.keys(s.jugadores)
    return { juego: 'bingo', ids, detalle: { texto: `${modo(s.modo).nombre} · ${s.cantados.length} bolas` },
      jugadores: ids.map(id => ({ id, gano: id === s.ganador.id, lugar: id === s.ganador.id ? 1 : null, puntos: id === s.ganador.id ? 5 : 0 })) }
  }
  if (s.juego === 'marca') {
    const ids = s.orden || []
    const lugar = Object.fromEntries((s.adivinaron || []).map((a, i) => [a.id, i + 1]))
    return { juego: 'marca', ids,
      detalle: { texto: `${categoria(s.categoria).nombre} · ${s.ronda} ${s.ronda === 1 ? 'ronda' : 'rondas'}` },
      jugadores: ids.map(id => ({ id, lugar: lugar[id] || null, gano: lugar[id] === 1, puntos: PODIO[lugar[id] - 1] || 0 })) }
  }
  if (s.juego === 'impostor') {
    if (!s.resultado) return null
    const ids = s.orden || []
    const grupo = s.resultado.ganador === 'grupo'
    return { juego: 'impostor', ids,
      detalle: { texto: `Palabra «${s.palabra.p}» · ${nom(s.impostor)} era el impostor · ${grupo ? 'lo descubrieron' : 'se salió con la suya'}`, impostor: s.impostor },
      jugadores: ids.map(id => {
        const gano = grupo ? id !== s.impostor : id === s.impostor
        return { id, gano, lugar: gano ? 1 : null, puntos: gano ? (grupo ? 1 : 3) : 0 }
      }) }
  }
  if (s.juego === 'stop') {
    const ids = Object.keys(s.jugadores)
    const pts = id => s.puntos?.[id] || 0
    const lugar = lugares(ids, pts)
    return { juego: 'stop', ids, detalle: { texto: `Letras ${(s.letras || []).join(', ')} · ${(s.cats || []).map(nombreCategoria).join(', ')}` },
      jugadores: ids.map(id => ({ id, marcador: pts(id), lugar: lugar[id], gano: lugar[id] === 1 && pts(id) > 0, puntos: pts(id) > 0 ? PODIO[lugar[id] - 1] || 0 : 0 })) }
  }
  if (s.juego === 'mimica') {
    if (!s.equipos) return null
    const ids = [...s.equipos.A, ...s.equipos.B]
    const { A, B } = s.puntos
    const gana = A === B ? null : A > B ? 'A' : 'B'
    const marca = {}
    for (const h of s.historial || []) marca[h.actor] = (marca[h.actor] || 0) + h.pts
    return { juego: 'mimica', ids, detalle: { texto: `Rojo ${A} · Azul ${B}${gana ? ` · ganó el ${gana === 'A' ? 'Rojo' : 'Azul'}` : ' · empate'}` },
      jugadores: ids.map(id => {
        const eq = s.equipos.A.includes(id) ? 'A' : 'B'
        const gano = gana === eq
        return { id, marcador: marca[id] || 0, gano, lugar: gana ? (gano ? 1 : 2) : 1, puntos: gana ? (gano ? 3 : 0) : 1 }
      }) }
  }
  if (s.juego === 'papa') {
    if (!s.ganador) return null
    const ids = Object.keys(s.vidas || {})
    const orden = [s.ganador, ...[...(s.fuera || [])].reverse()].filter((id, i, l) => l.indexOf(id) === i)
    const lugar = id => orden.indexOf(id) + 1 || null
    return { juego: 'papa', ids, detalle: { texto: `${s.ronda} ${s.ronda === 1 ? 'ronda' : 'rondas'} · ${s.vidasIni} ${s.vidasIni === 1 ? 'vida' : 'vidas'}${s.fuera?.length ? ` · primero en caer: ${nom(s.fuera[0])}` : ''}` },
      jugadores: ids.map(id => ({ id, lugar: lugar(id), gano: id === s.ganador, puntos: PODIO[lugar(id) - 1] || 0 })) }
  }
  if (s.juego === 'trivia') {
    const ids = Object.keys(s.jugadores)
    const a = id => s.aciertos?.[id] || 0
    const orden = ordenTrivia(ids, s.aciertos || {}, s.tiempo || {})
    const lugar = {}
    orden.forEach((id, i) => { const prev = orden[i - 1]; lugar[id] = i && a(id) === a(prev) && (s.tiempo?.[id] || 0) === (s.tiempo?.[prev] || 0) ? lugar[prev] : i + 1 })
    return { juego: 'trivia', ids, detalle: { texto: `${s.preguntas?.length || s.cantidad} preguntas de menos a más · ${categoriaTrivia(s.categoria).nombre}` },
      jugadores: ids.map(id => ({ id, marcador: a(id), lugar: lugar[id], gano: lugar[id] === 1 && a(id) > 0, puntos: a(id) > 0 ? PODIO[lugar[id] - 1] || 0 : 0 })) }
  }
  if (s.juego === 'rapido') {
    const ids = Object.keys(s.jugadores)
    const pts = id => s.puntos?.[id] || 0
    const lugar = lugares(ids, pts)
    return { juego: 'rapido', ids, detalle: { texto: `${s.preguntas?.length || s.cantidad} preguntas · ${categoriaRapido(s.categoria).nombre}` },
      jugadores: ids.map(id => ({ id, marcador: pts(id), lugar: lugar[id], gano: lugar[id] === 1 && pts(id) > 0, puntos: pts(id) > 0 ? PODIO[lugar[id] - 1] || 0 : 0 })) }
  }
  return null
}

// Guarda la partida cuando el anfitrión llega a «fin». No repite (clave = partida).
export function useRegistrarPartida(ev, s) {
  const clave = s.partida
  const termino = s.fase === 'fin'
  useEffect(() => {
    if (!termino || !clave) return
    const llave = `${s.juego || 'bingo'}:${clave}`
    if (leer(ev.id).includes(llave) || enVuelo.has(llave)) return
    const p = armarPartida(s)
    if (!p || p.ids.length < 2 || p.ids.some(esBot)) return
    enVuelo.add(llave)
    guardarPartida(ev.id, p.juego, clave, { detalle: p.detalle, jugadores: p.jugadores })
      .then(() => {
        try { localStorage.setItem(claveLocal(ev.id), JSON.stringify([...leer(ev.id), llave].slice(-200))) } catch { /* sin memoria */ }
        window.dispatchEvent(new Event(EVENTO_GUARDADA))
      })
      .catch(e => {
        if (!avisado) { avisado = true; toast.error(/sno_guardar_partida|function|schema/i.test(e?.message || '') ? 'Falta activar el ranking (SQL de juegos) en Supabase.' : 'No se pudo guardar la partida en el ranking.') }
      })
      .finally(() => enVuelo.delete(llave))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [termino, clave, ev.id])
}
