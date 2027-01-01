import { useEffect, useRef } from 'react'
import { Play, Square, RotateCcw, Users, Volume2, VolumeX, Shuffle, SkipForward } from 'lucide-react'
import { ui } from '../marca.jsx'
import { FACILES, DIFICILES, RONDAS_MIMICA, SEG_PALABRA, puntosPalabra, EQUIPOS } from './mimica.js'
import { barajar, semillaMarca } from './marcas.js'
import { hablar } from './canal.js'
import { esBot, azar, entre } from './bots.js'
import { useAnfitrion, primerNombre } from './useAnfitrion.js'
import { Cartel } from './piezas.jsx'
import PartidaMimica from './JuegoMimica.jsx'
import { ModoTv, Opciones, EnVivo, PreguntaTv, TambienJuego, ModoPrueba, ModoJugador } from './Anfitrion.jsx'
import { useRegistrarPartida } from './registro.js'

const INICIAL = { juego: 'mimica', fase: 'config', armado: 'azar', asignar: {}, juecesElegidos: {}, tv: false, vozAqui: true, yo: '', jugadores: {} }
const otro = eq => (eq === 'A' ? 'B' : 'A')

// Quién juzga un turno: el juez neutral, o el juez del equipo contrario
export const juezDelTurno = (g, eq) => g.juez || g.jueces?.[otro(eq)] || null

function publico(g) {
  const t = g.turnos?.[g.i]
  return {
    juego: 'mimica', partida: g.partida, fase: g.fase, armado: g.armado, tv: !!g.tv,
    jugadores: Object.entries(g.jugadores).map(([id, j]) => ({ id, nombre: j.nombre, bot: esBot(id) })),
    hayBots: Object.keys(g.jugadores).some(esBot),
    equipos: g.equipos || null, juez: g.juez || null, jueces: g.jueces || {},
    i: g.i || 0, total: g.turnos?.length || 0, actual: t || null, juezTurno: t ? juezDelTurno(g, t.eq) : null,
    palabras: g.palabras || [], k: g.k || 0,
    turno: g.fase === 'actuando' ? { n: (g.i || 0) * 10 + (g.k || 0), restanMs: Math.max(0, g.hasta - Date.now()) } : null,
    puntos: g.puntos || { A: 0, B: 0 }, historial: g.historial || [], banner: g.banner || null,
  }
}

// Anfitrión de «Mimos y muecas»: dos equipos, cada quien actúa 4 palabras por turno, 10 s cada una.
export default function AnfitrionMimica({ ev, invitados }) {
  const { g, s, listo, cambiar, reloj, limpiar, canal } = useAnfitrion(ev, `sno-mimica-${ev.id}`, INICIAL, {
    publico,
    hola: ({ id, nombre }) => { g.current.jugadores[id] = { nombre: primerNombre(nombre) } },
    accion: d => {
      if (d.tipo === 'empezar') empezarTurno(d.de)
      if (d.tipo === 'acierto') acierto(d.de, d.k)
      if (d.tipo === 'marcar') marcar(d.de, d.idx, d.ok)
      if (d.tipo === 'confirmar') confirmar(d.de)
    },
    reanudar: () => armar(),
  })
  useRegistrarPartida(ev, s)
  const nombre = id => g.current.jugadores[id]?.nombre || 'Alguien'
  const actor = () => g.current.turnos?.[g.current.i]?.actor

  // Relojes y bots según la fase (también al recargar la página)
  function armar() {
    const x = g.current
    const t = x.turnos?.[x.i]
    if (!t) return
    if (x.fase === 'listo' && esBot(t.actor)) reloj('bot', 2500, () => empezarTurno(t.actor))
    if (x.fase === 'actuando') {
      const i = x.i, k = x.k
      reloj('palabra', x.hasta - Date.now(), () => perder(i, k))
      // Un bot hace que le adivinen 2 de cada 3, entre 2 y 9 segundos
      if (esBot(t.actor) && azar() < 0.66) reloj('bot', entre(2000, 9000), () => acierto(t.actor, k))
      else reloj('bot', 0, () => {})
    }
    if (x.fase === 'revision' && esBot(juezDelTurno(x, t.eq))) reloj('bot', 3000, () => confirmar(juezDelTurno(x, t.eq)))
  }

  function sacar(mazo, n) {
    const x = g.current
    if (x[mazo].length < n) x[mazo] = barajar(mazo === 'mazoF' ? FACILES : DIFICILES)
    return x[mazo].splice(0, n)
  }
  // Puede empezar el actor o el organizador (para destrabar)
  function empezarTurno(de) {
    const x = g.current
    const t = x.turnos?.[x.i]
    if (x.fase !== 'listo' || !t || (de && de !== t.actor)) return
    const r = RONDAS_MIMICA[t.ronda - 1]
    x.palabras = barajar([...sacar('mazoF', r.faciles).map(p => ({ p, dif: false })), ...sacar('mazoD', r.dificiles).map(p => ({ p, dif: true }))])
      .sort((a, b) => a.dif - b.dif).map(w => ({ ...w, estado: 'pendiente' }))
    x.k = 0; x.fase = 'actuando'; x.hasta = Date.now() + SEG_PALABRA * 1000; x.banner = null
    armar()
    listo()
  }
  function siguientePalabra() {
    const x = g.current
    x.k += 1
    if (x.k >= x.palabras.length) { limpiar(); x.fase = 'revision' }
    else x.hasta = Date.now() + SEG_PALABRA * 1000
    armar()
    listo()
  }
  function acierto(de, k) {
    const x = g.current
    if (x.fase !== 'actuando' || de !== actor() || (k != null && k !== x.k)) return
    x.palabras[x.k].estado = 'ok'
    siguientePalabra()
  }
  function perder(i, k) {
    const x = g.current
    if (x.fase !== 'actuando' || x.i !== i || x.k !== k) return
    x.palabras[x.k].estado = 'perdida'
    siguientePalabra()
  }
  // El juez (o el organizador si no juega) puede corregir al final del turno
  const puedeJuzgar = de => { const x = g.current; const t = x.turnos?.[x.i]; return t && (de === juezDelTurno(x, t.eq) || de === null) }
  function marcar(de, idx, ok) {
    const x = g.current
    if (x.fase !== 'revision' || !puedeJuzgar(de) || !x.palabras[idx]) return
    x.palabras[idx].estado = ok ? 'ok' : 'perdida'
    listo()
  }
  function confirmar(de) {
    const x = g.current
    if (x.fase !== 'revision' || !puedeJuzgar(de)) return
    limpiar()
    const t = x.turnos[x.i]
    const pts = x.palabras.filter(w => w.estado === 'ok').reduce((n, w) => n + puntosPalabra(w), 0)
    x.puntos[t.eq] += pts
    x.historial.push({ ...t, pts, palabras: x.palabras })
    x.i += 1; x.palabras = []; x.k = 0
    if (x.i >= x.turnos.length) {
      x.fase = 'fin'
      const { A, B } = x.puntos
      const gana = A === B ? null : A > B ? 'A' : 'B'
      x.banner = { tipo: 'gano', emoji: gana ? EQUIPOS[gana].emoji : '🤝', t: Date.now(),
        titulo: gana ? `¡Ganó el ${EQUIPOS[gana].nombre}!` : '¡Empate!', frase: `${EQUIPOS.A.emoji} ${A} puntos · ${EQUIPOS.B.emoji} ${B} puntos` }
    } else x.fase = 'listo'
    armar()
    listo()
  }

  // Arma los equipos y el orden de turnos
  function empezar() {
    const x = g.current
    if (x.hostId && x.hostId !== x.yo) delete x.jugadores[x.hostId]
    if (x.yo) x.jugadores[x.yo] = { nombre: primerNombre(invitados.find(i => i.persona_id === x.yo)?.nombre) }
    x.hostId = x.yo || null
    const ids = Object.keys(x.jugadores)
    let A, B, juez = null, jueces = {}
    if (x.armado === 'elegir') {
      A = ids.filter(id => x.asignar[id] === 'A'); B = ids.filter(id => x.asignar[id] === 'B')
      const J = ids.filter(id => x.asignar[id] === 'J')
      juez = J[0] || null
      if (!juez) jueces = { A: A.includes(x.juecesElegidos.A) ? x.juecesElegidos.A : A[0], B: B.includes(x.juecesElegidos.B) ? x.juecesElegidos.B : B[0] }
    } else {
      const l = barajar(ids)
      if (l.length % 2) juez = l.pop()
      A = l.slice(0, l.length / 2); B = l.slice(l.length / 2)
      if (!juez) jueces = { A: A[Math.floor(azar() * A.length)], B: B[Math.floor(azar() * B.length)] }
    }
    if (!A.length || A.length !== B.length) return
    const turnos = []
    for (const r of RONDAS_MIMICA) A.forEach((a, n) => { turnos.push({ eq: 'A', actor: a, ronda: r.n }); turnos.push({ eq: 'B', actor: B[n], ronda: r.n }) })
    limpiar()
    Object.assign(x, { partida: semillaMarca(), equipos: { A, B }, juez, jueces, turnos, i: 0, k: 0, palabras: [], puntos: { A: 0, B: 0 }, historial: [],
      mazoF: barajar(FACILES), mazoD: barajar(DIFICILES), fase: 'equipos', banner: null })
    listo()
  }
  // Después de ver los equipos sorteados: primer turno
  function aJugar() {
    const x = g.current
    if (x.fase !== 'equipos') return
    x.fase = 'listo'
    armar()
    listo()
  }
  // Vuelve a sortear con los mismos jugadores
  function resortear() {
    const x = g.current
    if (x.fase !== 'equipos') return
    empezar()
  }
  function terminar() {
    if (!window.confirm('¿Terminar Mimos y muecas?')) return
    cambiar(x => { limpiar(); x.fase = 'config'; x.banner = null })
  }

  // Voz: anuncia cada turno
  const dicho = useRef(`${s.fase}-${s.i}`)
  useEffect(() => {
    const k = `${s.fase}-${s.i}`
    if (dicho.current === k) return
    dicho.current = k
    if (s.vozAqui === false) return
    const t = s.turnos?.[s.i]
    if (s.fase === 'equipos' && s.equipos) {
      const lista = eq => s.equipos[eq].map(nombre).join(', ')
      hablar(`Equipo Rojo: ${lista('A')}. Equipo Azul: ${lista('B')}.${s.juez ? ` Juez de todos: ${nombre(s.juez)}.` : ''}`, 'mujer')
    } else if (s.fase === 'listo' && t) hablar(`Turno de ${nombre(t.actor)}, del ${EQUIPOS[t.eq].nombre}`, 'mujer')
    else if (s.fase === 'fin' && s.banner) hablar(s.banner.titulo, 'mujer')
  })

  const jugadores = Object.entries(s.jugadores)
  const urlTv = `${window.location.origin}${import.meta.env.BASE_URL}organizar/tv?e=${ev.id}&t=${encodeURIComponent(ev.titulo || "")}`
  // En «elegir»: cada jugador pasa por Rojo → Azul → Juez
  const todos = [...jugadores.map(([id, j]) => [id, j.nombre]), ...(s.yo && !s.jugadores[s.yo] ? [[s.yo, primerNombre(invitados.find(i => i.persona_id === s.yo)?.nombre)]] : [])]
  const grupo = l => todos.filter(([id]) => (s.asignar[id] || '') === l)
  const ciclo = id => cambiar(x => { const v = x.asignar[id]; x.asignar[id] = v === 'A' ? 'B' : v === 'B' ? 'J' : 'A' })
  const validoElegir = grupo('A').length > 0 && grupo('A').length === grupo('B').length && grupo('J').length <= 1 && todos.every(([id]) => s.asignar[id])
  const listoParaEmpezar = s.armado === 'elegir' ? validoElegir : todos.length >= 2
  const t = s.turnos?.[s.i]

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[30px] font-bold leading-tight tracking-[-0.03em]">Mimos y muecas</h2>
        <p className="mt-1 text-[15px] text-slate-500">Dos equipos. En su turno, cada quien actúa 4 palabras sin hablar: 10 segundos por palabra. Fáciles valen 1 punto y difíciles 2.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <EnVivo conectado={canal.conectado} />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 font-semibold"><Users size={14} />{jugadores.length} {jugadores.length === 1 ? 'jugador' : 'jugadores'}</span>
        {s.tv && s.fase !== 'config' && <ModoTv url={urlTv} />}
      </div>

      {s.fase === 'config' ? (
        <div className="space-y-5">
          <PreguntaTv s={s} cambiar={cambiar} url={urlTv}
            textoTv="Abrí «Modo TV» en la tele: muestra el marcador, el reloj y las cartas que se van destapando."
            textoSinTv="Las cartas se van destapando en los teléfonos de todos." />
          <section className={`${ui.tarjeta} space-y-5`}>
            <Opciones titulo="¿Cómo se arman los equipos?" valor={s.armado} opciones={[['azar', '🎲 Al azar'], ['elegir', '✋ Los elijo yo']]} cambiar={v => cambiar(x => { x.armado = v })} />
            {s.armado === 'azar' ? (
              <div className="-mt-2 space-y-2">
                <p className="text-[13px] text-slate-500">Se reparten parejo. Si son impares, el que sobra es el juez de todos; si son pares, cada equipo tiene un juez (que también juega). Primero vas a ver los equipos completos y podés volver a sortear.</p>
                {todos.length >= 2 && <p className="rounded-2xl bg-slate-100 p-3 text-center text-[14px] font-bold">{todos.length} jugadores → {EQUIPOS.A.emoji} {Math.floor(todos.length / 2)} y {EQUIPOS.B.emoji} {Math.floor(todos.length / 2)}{todos.length % 2 ? ' · ⚖️ 1 juez de todos' : ' · ⚖️ un juez en cada equipo'}</p>}
              </div>
            ) : (
              <div className="-mt-2 space-y-3">
                <p className="text-[13px] text-slate-500">Tocá cada nombre para pasarlo por {EQUIPOS.A.emoji} Rojo → {EQUIPOS.B.emoji} Azul → ⚖️ Juez. Los equipos tienen que quedar del mismo tamaño; si sobra uno, ese es el juez.</p>
                <div className="flex flex-wrap gap-2">
                  {todos.map(([id, n]) => {
                    const v = s.asignar[id]
                    return <button key={id} onClick={() => ciclo(id)} className={`h-10 rounded-full border-2 px-3.5 text-[14px] font-bold ${v === 'A' ? 'border-[#e5484d] text-[#ff8a8d]' : v === 'B' ? 'border-[#3b82f6] text-[#8db8ff]' : v === 'J' ? 'border-[#f2b134] text-[#f2b134]' : 'border-slate-200 text-slate-400'}`}>
                      {v === 'A' ? EQUIPOS.A.emoji : v === 'B' ? EQUIPOS.B.emoji : v === 'J' ? '⚖️' : '＋'} {esBot(id) ? '🤖 ' : ''}{n}</button>
                  })}
                </div>
                {grupo('J').length === 0 && grupo('A').length > 0 && ['A', 'B'].map(eq => (
                  <label key={eq} className="block">
                    <span className="mb-1 block text-[13px] font-bold text-slate-500">Juez del {EQUIPOS[eq].emoji} {EQUIPOS[eq].nombre} (juzga al otro equipo)</span>
                    <select className={ui.campo} value={s.juecesElegidos[eq] || ''} onChange={e => cambiar(x => { x.juecesElegidos[eq] = e.target.value })}>
                      {grupo(eq).map(([id, n]) => <option key={id} value={id}>{n}</option>)}
                    </select>
                  </label>
                ))}
                {!validoElegir && todos.length > 0 && <p className="text-[13px] font-semibold text-amber-700">Rojo y Azul deben tener la misma cantidad, todos asignados y como máximo un juez.</p>}
              </div>
            )}
            <TambienJuego s={s} cambiar={cambiar} invitados={invitados} nota="Si jugás, tus palabras te aparecen aquí cuando te toque (y no ves las de tu equipo)." />
            <ModoPrueba s={s} cambiar={cambiar} />
          </section>
          {s.armado === 'azar' && <div className="flex flex-wrap gap-2">
            {jugadores.length ? jugadores.map(([id, j]) => <span key={id} className="rounded-full border border-slate-200 px-3 py-1.5 text-[14px] font-semibold">{esBot(id) ? '🤖 ' : ''}{j.nombre}</span>)
              : <p className="w-full rounded-2xl border border-dashed border-slate-200 p-4 text-center text-[14px] text-slate-500">Todavía nadie entró. Pediles que abran su enlace y toquen «🎮 Juegos».</p>}
          </div>}
          <button onClick={empezar} disabled={!listoParaEmpezar} className={`${ui.btn} h-14 w-full text-base`}>{s.armado === 'azar' ? <Shuffle size={19} /> : <Play size={19} />}{s.armado === 'azar' ? 'Sortear equipos' : 'Ver equipos'}</button>
          {!listoParaEmpezar && s.armado === 'azar' && <p className="-mt-3 text-center text-[13px] text-slate-500">Se necesitan al menos 2 jugadores.</p>}
        </div>
      ) : (
        <ModoJugador terminado={s.fase === 'fin'} activo={!!s.yo} extra={s.fase === 'equipos' && (
          <div className="space-y-2">
            <button onClick={aJugar} className={`${ui.btn} h-14 w-full text-base`}><Play size={18} />¡A jugar! Primer turno</button>
            {s.armado === 'azar' && <button onClick={resortear} className={`${ui.btnSuave} h-11 w-full`}><Shuffle size={16} />Volver a sortear</button>}
          </div>
        )} nombre={invitados.find(i => i.persona_id === s.yo)?.nombre?.split(' ')[0]} controles={<>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => cambiar(x => { x.vozAqui = !x.vozAqui })} className={ui.btnMini}>{s.vozAqui ? <><Volume2 size={14} />Voz aquí: sí</> : <><VolumeX size={14} />Voz aquí: no</>}</button>
            {s.fase === 'equipos' && !s.yo && <button onClick={aJugar} className={ui.btnMini}><Play size={14} />¡A jugar! Primer turno</button>}
            {s.fase === 'equipos' && !s.yo && s.armado === 'azar' && <button onClick={resortear} className={ui.btnMini}><Shuffle size={14} />Volver a sortear</button>}
            {s.fase === 'listo' && t && t.actor !== s.yo && <button onClick={() => empezarTurno(null)} className={ui.btnMini}><Play size={14} />Empezar el turno de {nombre(t.actor)}</button>}
            {s.fase === 'revision' && <button onClick={() => confirmar(null)} className={ui.btnMini}><SkipForward size={14} />{s.yo ? 'Seguir (si el juez no responde)' : 'Confirmar y seguir'}</button>}
            {s.fase !== 'fin' && <button onClick={terminar} className={ui.btnMini}><Square size={13} />Terminar</button>}
          </div>
          {s.fase === 'fin' && <button onClick={() => cambiar(x => { x.fase = 'config'; x.banner = null })} className={`${ui.btn} w-full`}><RotateCcw size={17} />Jugar otra vez</button>}
        </>}>
          <PartidaMimica s={publico(s)} yoId={s.yo || null} director={!s.yo}
            accion={(tipo, d = {}) => {
              const de = s.yo || null
              if (tipo === 'empezar') empezarTurno(de)
              if (tipo === 'acierto' && de) acierto(de, d.k)
              if (tipo === 'marcar') marcar(de, d.idx, d.ok)
              if (tipo === 'confirmar') confirmar(de)
            }} />
        </ModoJugador>
      )}
      <Cartel banner={s.banner} />
    </div>
  )
}
