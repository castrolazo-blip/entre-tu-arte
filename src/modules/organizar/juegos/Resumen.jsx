import { useCallback, useEffect, useState } from 'react'
import { Loader2, MessageCircle, RefreshCw, Trash2 } from 'lucide-react'
import { ui } from '../marca.jsx'
import toast from 'react-hot-toast'
import { mensajeError, resumenJuegos, miResumenJuegos, borrarPartidas } from '../servicio.js'
import { EVENTO_GUARDADA } from './registro.js'

const NOMBRES = { bingo: '🎱 Bingo', marca: '🏷️ Adivina la marca', impostor: '🕵️ El impostor', rapido: '⚡ El más rápido', trivia: '🧠 Trivia', stop: '✍️ Bachillerato Stop', papa: '🥔 Papa caliente', mimica: '🎭 Mimos y muecas' }
const MEDALLA = ['🥇', '🥈', '🥉']
const hora = t => new Date(t).toLocaleTimeString('es-SV', { hour: 'numeric', minute: '2-digit' })

// Suma los puntos de las partidas de esta noche
export function rankingNoche(noche) {
  const m = new Map()
  for (const p of noche) for (const j of p.jugadores) {
    const x = m.get(j.id) || { id: j.id, nombre: j.nombre, yo: j.yo, puntos: 0, victorias: 0, partidas: 0 }
    x.puntos += j.puntos; x.victorias += j.gano ? 1 : 0; x.partidas += 1
    m.set(j.id, x)
  }
  return [...m.values()].sort((a, b) => b.puntos - a.puntos || b.victorias - a.victorias || a.nombre.localeCompare(b.nombre))
}

function ganadores(p) {
  const g = p.jugadores.filter(j => j.gano)
  if (!g.length) return 'Sin ganador'
  if (p.juego === 'mimica') return `🏆 ${g.map(j => j.nombre).join(', ')}`
  if (p.juego === 'impostor' && g.length > 1) return `Ganó el grupo: ${g.map(j => j.nombre).join(', ')}`
  if (p.juego === 'rapido' || p.juego === 'trivia' || p.juego === 'marca' || p.juego === 'stop' || p.juego === 'papa') {
    return p.jugadores.filter(j => j.lugar && j.lugar <= 3).sort((a, b) => a.lugar - b.lugar)
      .map(j => `${MEDALLA[j.lugar - 1]} ${j.nombre}${j.marcador != null ? ` (${j.marcador})` : ''}`).join('  ')
  }
  return `🏆 ${g.map(j => j.nombre).join(', ')}`
}

export function textoResumen(titulo, d) {
  const r = rankingNoche(d.noche)
  const l = [`🎮 *Resumen de la noche · ${titulo}*`, '']
  d.noche.forEach((p, i) => l.push(`${i + 1}. ${NOMBRES[p.juego]} — ${ganadores(p)}`))
  if (r.length) {
    l.push('', '🏆 *Ranking de la noche*')
    r.slice(0, 10).forEach((x, i) => l.push(`${MEDALLA[i] || `${i + 1}.`} ${x.nombre} · ${x.puntos} pts`))
  }
  if (d.historico.length) {
    l.push('', `📈 *Ranking histórico* (${d.noches} ${d.noches === 1 ? 'noche' : 'noches'})`)
    d.historico.slice(0, 5).forEach((x, i) => l.push(`${MEDALLA[i] || `${i + 1}.`} ${x.nombre} · ${x.puntos} pts · ${x.victorias} ${x.victorias === 1 ? 'victoria' : 'victorias'}`))
  }
  l.push('', '_Si nos organizamos!_')
  return l.join('\n')
}

function Tabla({ filas, columnas }) {
  return (
    <div className="space-y-1">
      {filas.map((x, i) => (
        <div key={x.id} className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${x.yo ? 'bg-[color:var(--sno-acento-fondo)] ring-1 ring-[color:var(--sno-acento)]' : i < 3 ? 'bg-slate-50' : ''}`}>
          <span className="w-7 shrink-0 text-center text-[18px] font-black">{MEDALLA[i] || <span className="text-[14px] text-slate-400">{i + 1}</span>}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold">{x.nombre}{x.yo && <span className="font-semibold text-slate-500"> · vos</span>}</span>
            <span className="block text-[12px] leading-tight text-slate-500">{columnas(x)}</span>
          </span>
          <span className="w-14 shrink-0 text-right text-[17px] font-black">{x.puntos}<span className="text-[11px] font-semibold text-slate-400"> pts</span></span>
        </div>
      ))}
    </div>
  )
}

// Resumen de la noche + ranking histórico. cargar() devuelve { noche, historico, noches }.
export default function Resumen({ ev, cargar, refrescarCada = 0, ocultarSinSql = false, admin = false }) {
  const [d, setD] = useState(null)
  const [error, setError] = useState(null)
  const [vista, setVista] = useState('noche')
  const [cargando, setCargando] = useState(false)

  const leer = useCallback(async () => {
    setCargando(true)
    try { setD(await cargar()); setError(null) }
    catch (e) { setError(/sno_|function|schema|404/i.test(e?.message || '') && !/enlace|invitado/.test(e?.message || '') ? 'sql' : mensajeError(e)) }
    finally { setCargando(false) }
  }, [cargar])

  useEffect(() => {
    leer()
    window.addEventListener(EVENTO_GUARDADA, leer)
    const t = refrescarCada ? setInterval(() => { if (document.visibilityState === 'visible') leer() }, refrescarCada) : null
    return () => { window.removeEventListener(EVENTO_GUARDADA, leer); clearInterval(t) }
  }, [leer, refrescarCada])

  const noche = d ? rankingNoche(d.noche) : []
  // Solo el organizador: limpiar las partidas de prueba (una o todas las de esta noche)
  async function borrar(ids) {
    const msj = ids ? '¿Borrar esta partida del ranking?' : `¿Limpiar el ranking de esta noche? Se borran las ${d.noche.length} partidas de «${ev.titulo}» (también salen del histórico).`
    if (!window.confirm(msj)) return
    try { await borrarPartidas(ev.id, ids); toast.success(ids ? 'Partida borrada' : 'Ranking limpio'); leer() }
    catch (e) { toast.error(mensajeError(e)) }
  }
  if (ocultarSinSql && error === 'sql') return null

  return (
    <section className={ui.tarjeta}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">🏆 Resumen y ranking</h2>
        <button onClick={leer} disabled={cargando} className={ui.btnMini} aria-label="Actualizar">{cargando ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}</button>
      </div>

      {error === 'sql' && <p className="mt-3 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">Para guardar partidas y ver el ranking falta activar el SQL de juegos en Supabase (archivo <b>20261215000000_juegos_ranking.sql</b>).</p>}
      {error && error !== 'sql' && <p className="mt-3 text-sm text-slate-500">{error}</p>}
      {!d && !error && <div className="grid h-24 place-items-center"><Loader2 className="animate-spin text-slate-400" /></div>}

      {d && (
        <>
          <div className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-slate-100 p-1">
            {[['noche', 'Esta noche'], ['historico', 'Histórico']].map(([id, t]) => (
              <button key={id} onClick={() => setVista(id)} className={`h-9 rounded-full text-[14px] font-bold transition ${vista === id ? 'bg-[color:var(--sno-acento)] text-[#160a05]' : 'text-slate-500'}`}>{t}</button>
            ))}
          </div>

          {vista === 'noche' && (
            d.noche.length ? (
              <div className="mt-4 space-y-4">
                <Tabla filas={noche} columnas={x => <>{x.victorias} {x.victorias === 1 ? 'victoria' : 'victorias'} · {x.partidas} {x.partidas === 1 ? 'partida' : 'partidas'}</>} />
                <div>
                  <p className="mb-2 text-[12px] font-bold uppercase tracking-[0.16em] text-slate-500">Partidas ({d.noche.length})</p>
                  <ol className="space-y-2">
                    {d.noche.map((p, i) => (
                      <li key={p.id} className="rounded-2xl border border-slate-200 p-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-bold">{i + 1}. {NOMBRES[p.juego]}</span>
                          <span className="flex shrink-0 items-center gap-2 text-[12px] text-slate-400">{hora(p.creado)}
                            {admin && <button onClick={() => borrar([p.id])} aria-label="Borrar esta partida" className="grid h-7 w-7 place-items-center rounded-full border border-slate-200"><Trash2 size={13} /></button>}
                          </span>
                        </div>
                        <p className="mt-1 text-[14px] font-semibold">{ganadores(p)}</p>
                        {p.detalle?.texto && <p className="mt-0.5 text-[13px] text-slate-500">{p.detalle.texto}</p>}
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            ) : <p className="mt-4 text-sm text-slate-500">Todavía no termina ninguna partida esta noche. Cuando termine una, aparece aquí con sus ganadores. (Las de prueba con bots no cuentan.)</p>
          )}

          {vista === 'historico' && (
            d.historico.length ? (
              <div className="mt-4">
                <p className="mb-2 text-[13px] text-slate-500">{d.noches} {d.noches === 1 ? 'noche' : 'noches'} de juegos · ganar 5 pts, 2.º 3, 3.º 1 · impostor que gana 3, grupo que lo descubre 1 c/u.</p>
                <Tabla filas={d.historico} columnas={x => <>{x.victorias} {x.victorias === 1 ? 'victoria' : 'victorias'} · {x.partidas} {x.partidas === 1 ? 'partida' : 'partidas'} · {x.noches} {x.noches === 1 ? 'noche' : 'noches'}</>} />
              </div>
            ) : <p className="mt-4 text-sm text-slate-500">El ranking se arma con las partidas de todas las noches. Todavía no hay ninguna.</p>
          )}

          {admin && d.noche.length > 0 && (
            <button onClick={() => borrar(null)} className={`${ui.btnMini} mr-2 mt-4`}><Trash2 size={14} />Limpiar ranking de esta noche</button>
          )}
          {d.noche.length > 0 && (
            <a href={`https://wa.me/?text=${encodeURIComponent(textoResumen(ev.titulo, d))}`} target="_blank" rel="noreferrer" className={`${ui.btnMini} mt-4`}>
              <MessageCircle size={14} className="text-[#25D366]" />Enviar resumen al grupo
            </a>
          )}
        </>
      )}
    </section>
  )
}

// El ranking no va a la vista: queda guardado detrás de un botón para que las pantallas de juego sean limpias
export function RankingPlegado({ children }) {
  const [abierto, setAbierto] = useState(false)
  if (abierto) return (
    <div className="space-y-2">
      <button onClick={() => setAbierto(false)} className="inline-flex items-center gap-1.5 px-1 text-[13px] font-semibold text-slate-500">🏆 Ocultar ranking</button>
      {children}
    </div>
  )
  return (
    <div className="text-center">
      <button onClick={() => setAbierto(true)} className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-4 py-2 text-[13px] font-semibold text-slate-500">🏆 Ver ranking</button>
    </div>
  )
}

export function ResumenAdmin({ ev }) {
  const cargar = useCallback(() => resumenJuegos(ev.id), [ev.id])
  return <Resumen ev={ev} cargar={cargar} admin />
}

export function ResumenMio({ ev, token }) {
  const cargar = useCallback(() => miResumenJuegos(token, ev.id), [token, ev.id])
  return <Resumen ev={ev} cargar={cargar} refrescarCada={30000} ocultarSinSql />
}
