import { useEffect, useRef } from 'react'
import { Play, SkipForward, Square, RotateCcw, Users, Volume2, VolumeX } from 'lucide-react'
import { ui } from '../marca.jsx'
import { CATEGORIAS_RAPIDO, TODAS_RAPIDO, categoriaRapido, puntosPor, elegirPreguntas } from './rapido.js'
import { barajar, semillaMarca } from './marcas.js'
import { hablar } from './canal.js'
import { esBot, azar, entre } from './bots.js'
import { useAnfitrion, primerNombre } from './useAnfitrion.js'
import { Cartel } from './piezas.jsx'
import PartidaRapido from './JuegoRapido.jsx'
import { ModoTv, Opciones, EnVivo, PreguntaTv, TambienJuego, ModoPrueba, ModoJugador } from './Anfitrion.jsx'
import { useRegistrarPartida } from './registro.js'

const PAUSA_RESULTADO = 7000
const INICIAL = { juego: 'rapido', fase: 'config', categoria: 'todas', cantidad: 10, seg: 15, tv: false, vozAqui: true, yo: '', jugadores: {} }

function publico(g) {
  const p = g.preguntas?.[g.i]
  const revelar = g.fase === 'resultado' || g.fase === 'fin'
  return {
    juego: 'rapido', partida: g.partida, fase: g.fase, categoria: g.categoria, cantidad: g.cantidad, seg: g.seg, tv: !!g.tv,
    jugadores: Object.entries(g.jugadores).map(([id, j]) => ({ id, nombre: j.nombre, bot: esBot(id) })),
    hayBots: Object.keys(g.jugadores).some(esBot),
    n: (g.i || 0) + 1, total: g.preguntas?.length || g.cantidad, pregunta: p?.q || '', opciones: p?.opciones || [],
    turno: g.fase === 'pregunta' ? { n: g.i + 1, restanMs: Math.max(0, g.hasta - Date.now()) } : null,
    respondieron: Object.keys(g.respuestas || {}),
    correcta: revelar ? p?.correcta : null, respuestas: g.fase === 'resultado' ? g.respuestas : {},
    ganados: g.fase === 'resultado' ? g.ganados : {}, puntos: g.puntos || {}, banner: g.banner || null,
  }
}

// Anfitrión de «El más rápido»: la misma pregunta a todos; gana quien acierta más rápido.
export default function AnfitrionRapido({ ev, invitados }) {
  const { g, s, listo, cambiar, reloj, limpiar, canal } = useAnfitrion(ev, `sno-rapido-${ev.id}`, INICIAL, {
    publico,
    hola: ({ id, nombre }) => { g.current.jugadores[id] = { nombre: primerNombre(nombre) } },
    accion: d => { if (d.tipo === 'responder') responder(d.de, d.opcion) },
    reanudar: () => armar(),
  })
  useRegistrarPartida(ev, s)
  const nombre = id => g.current.jugadores[id]?.nombre || 'Alguien'

  function armar() {
    const x = g.current
    if (x.fase === 'pregunta') {
      const i = x.i
      reloj('fase', x.hasta - Date.now(), () => revelar(i))
      for (const id of Object.keys(x.jugadores).filter(esBot)) {
        if (x.respuestas[id]) continue
        // Un bot acierta 6 de cada 10 y tarda entre 2 s y casi todo el tiempo
        reloj(`bot-${id}`, entre(2000, x.seg * 900), () => {
          const p = x.preguntas[x.i]
          responder(id, azar() < 0.6 ? p.correcta : (p.correcta + entre(1, 3)) % 4)
        })
      }
    }
    if (x.fase === 'resultado') { const i = x.i; reloj('fase', PAUSA_RESULTADO, () => siguiente(i)) }
  }
  function nuevaPregunta() {
    const x = g.current
    x.fase = 'pregunta'; x.respuestas = {}; x.ganados = {}
    x.inicio = Date.now(); x.hasta = x.inicio + x.seg * 1000
    armar()
  }
  function responder(id, opcion) {
    const x = g.current
    if (x.fase !== 'pregunta' || !x.jugadores[id] || x.respuestas[id] || ![0, 1, 2, 3].includes(opcion)) return
    x.respuestas[id] = { opcion, ms: Date.now() - x.inicio }
    if (Object.keys(x.jugadores).every(j => x.respuestas[j])) { revelar(x.i); return }
    listo()
  }
  function revelar(i) {
    const x = g.current
    if (x.fase !== 'pregunta' || x.i !== i) return
    limpiar()
    const p = x.preguntas[x.i]
    for (const [id, r] of Object.entries(x.respuestas)) {
      const pts = r.opcion === p.correcta ? puntosPor(r.ms, x.seg) : 0
      x.ganados[id] = pts
      x.puntos[id] = (x.puntos[id] || 0) + pts
    }
    for (const id of Object.keys(x.jugadores)) if (x.ganados[id] == null) x.ganados[id] = 0
    x.fase = 'resultado'
    armar()
    listo()
  }
  function siguiente(i) {
    const x = g.current
    if (x.fase !== 'resultado' || x.i !== i) return
    limpiar()
    if (x.i + 1 >= x.preguntas.length) {
      x.fase = 'fin'
      const top = Object.entries(x.puntos).sort((a, b) => b[1] - a[1])
      if (top.length) x.banner = { tipo: 'gano', emoji: '⚡', t: Date.now(), titulo: `¡${nombre(top[0][0])} se lleva el primer lugar!`, frase: `${top[0][1]} puntos.${top[1] ? ` Segundo lugar: ${nombre(top[1][0])}.` : ''}` }
    } else { x.i += 1; nuevaPregunta() }
    listo()
  }

  function empezar() {
    const x = g.current
    if (x.yo) x.jugadores[x.yo] = { nombre: primerNombre(invitados.find(i => i.persona_id === x.yo)?.nombre) }
    if (!Object.keys(x.jugadores).length) return
    const base = x.categoria === 'todas' ? CATEGORIAS_RAPIDO.flatMap(c => c.preguntas) : categoriaRapido(x.categoria).preguntas
    const preguntas = elegirPreguntas(base, x.cantidad, barajar).map(p => {   // sin repetir las de las últimas partidas
      const opciones = barajar([p.r, ...p.o])
      return { q: p.q, opciones, correcta: opciones.indexOf(p.r) }
    })
    limpiar()
    Object.assign(x, { partida: semillaMarca(), preguntas, i: 0, puntos: {}, banner: null })
    nuevaPregunta()
    listo()
  }

  // Voz: lee cada pregunta
  const dicho = useRef(s.fase === 'pregunta' ? s.i : null)
  useEffect(() => {
    if (s.vozAqui !== false && s.fase === 'pregunta' && dicho.current !== s.i) hablar(s.preguntas[s.i].q, 'mujer')
    else if (s.vozAqui !== false && s.fase === 'fin' && s.banner && dicho.current !== 'fin') hablar(s.banner.titulo, 'mujer')
    dicho.current = s.fase === 'pregunta' ? s.i : s.fase === 'fin' ? 'fin' : dicho.current
  })

  const jugadores = Object.entries(s.jugadores)
  const urlTv = `${window.location.origin}${import.meta.env.BASE_URL}organizar/tv?e=${ev.id}&t=${encodeURIComponent(ev.titulo || "")}`
  const total = jugadores.length + (s.yo && !s.jugadores[s.yo] ? 1 : 0)

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[30px] font-bold leading-tight tracking-[-0.03em]">El más rápido</h2>
        <p className="mt-1 text-[15px] text-slate-500">La misma pregunta a todos a la vez. Acertar da 500 puntos y hasta 500 más por rapidez.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <EnVivo conectado={canal.conectado} />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 font-semibold"><Users size={14} />{jugadores.length} {jugadores.length === 1 ? 'jugador' : 'jugadores'}</span>
        {s.tv && s.fase !== 'config' && <ModoTv url={urlTv} />}
      </div>

      {s.fase === 'config' ? (
        <div className="space-y-5">
          <PreguntaTv s={s} cambiar={cambiar} url={urlTv}
            textoTv="Abrí «Modo TV» en la tele: muestra la pregunta, las opciones y la tabla de posiciones."
            textoSinTv="Todo se ve en los teléfonos y el tuyo lee cada pregunta en voz alta." />
          <section className={`${ui.tarjeta} space-y-5`}>
            <Opciones titulo="Categoría" valor={s.categoria} opciones={[TODAS_RAPIDO, ...CATEGORIAS_RAPIDO].map(c => [c.id, c.nombre])} cambiar={v => cambiar(x => { x.categoria = v })} />
            <Opciones titulo="Cantidad de preguntas" valor={s.cantidad} opciones={[[5, '5'], [10, '10'], [15, '15'], [20, '20']]} cambiar={v => cambiar(x => { x.cantidad = v })} />
            <Opciones titulo="Tiempo por pregunta" valor={s.seg} opciones={[[10, '10 s'], [15, '15 s'], [20, '20 s']]} cambiar={v => cambiar(x => { x.seg = v })} />
            <TambienJuego s={s} cambiar={cambiar} invitados={invitados} nota="Si jugás, las preguntas aparecen aquí mismo." />
            <ModoPrueba s={s} cambiar={cambiar} />
          </section>
          <div className="flex flex-wrap gap-2">
            {jugadores.length ? jugadores.map(([id, j]) => <span key={id} className="rounded-full border border-slate-200 px-3 py-1.5 text-[14px] font-semibold">{esBot(id) ? '🤖 ' : ''}{j.nombre}</span>)
              : <p className="w-full rounded-2xl border border-dashed border-slate-200 p-4 text-center text-[14px] text-slate-500">Todavía nadie entró. Pediles que abran su enlace y toquen «🎮 Juegos».</p>}
          </div>
          <button onClick={empezar} disabled={total < 1} className={`${ui.btn} h-14 w-full text-base`}><Play size={19} />Empezar las preguntas</button>
        </div>
      ) : (
        <ModoJugador terminado={s.fase === 'fin'} activo={!!s.yo} nombre={invitados.find(i => i.persona_id === s.yo)?.nombre?.split(' ')[0]} controles={<>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => cambiar(x => { x.vozAqui = !x.vozAqui })} className={ui.btnMini}>{s.vozAqui ? <><Volume2 size={14} />Voz aquí: sí</> : <><VolumeX size={14} />Voz aquí: no</>}</button>
            {s.fase === 'pregunta' && <button onClick={() => revelar(s.i)} className={ui.btnMini}><SkipForward size={14} />Cerrar pregunta</button>}
            {s.fase === 'resultado' && <button onClick={() => siguiente(s.i)} className={ui.btnMini}><SkipForward size={14} />Siguiente</button>}
            {s.fase !== 'fin' && <button onClick={() => window.confirm('¿Terminar el juego?') && cambiar(x => { limpiar(); x.fase = 'config'; x.banner = null })} className={ui.btnMini}><Square size={13} />Terminar</button>}
          </div>
          {s.fase === 'fin' && <button onClick={() => cambiar(x => { x.fase = 'config'; x.banner = null })} className={`${ui.btn} w-full`}><RotateCcw size={17} />Jugar otra vez</button>}
        </>}>
          <PartidaRapido s={publico(s)} yoId={s.yo || null} accion={(tipo, d) => tipo === 'responder' && s.yo && responder(s.yo, d.opcion)} />
        </ModoJugador>
      )}
      <Cartel banner={s.banner} />
    </div>
  )
}
