import { useEffect, useRef } from 'react'
import { Play, SkipForward, Square, RotateCcw, Users, Volume2, VolumeX, X } from 'lucide-react'
import { ui } from '../marca.jsx'
import { CATEGORIAS_TRIVIA, TODAS_TRIVIA, CANTIDADES_TRIVIA, armarPreguntas, ordenTrivia, nivelDe } from './trivia.js'
import { barajar, semillaMarca } from './marcas.js'
import { hablar } from './canal.js'
import { esBot, azar, entre } from './bots.js'
import { useAnfitrion, primerNombre } from './useAnfitrion.js'
import { Cartel } from './piezas.jsx'
import PartidaTrivia from './JuegoTrivia.jsx'
import { ModoTv, Opciones, EnVivo, PreguntaTv, TambienJuego, ModoPrueba, ModoJugador } from './Anfitrion.jsx'
import { useRegistrarPartida } from './registro.js'

const PAUSA_RESULTADO = 6000
const PAUSA_NIVEL = 4000
const INICIAL = { juego: 'trivia', fase: 'config', categoria: 'todas', cantidad: 15, seg: 20, tv: false, vozAqui: true, yo: '', jugadores: {}, fuera: {} }

function publico(g) {
  const p = g.preguntas?.[g.i]
  const revelar = g.fase === 'resultado' || g.fase === 'fin'
  const ids = Object.keys(g.jugadores)
  return {
    juego: 'trivia', partida: g.partida, fase: g.fase, categoria: g.categoria, cantidad: g.cantidad, seg: g.seg, tv: !!g.tv,
    jugadores: Object.entries(g.jugadores).map(([id, j]) => ({ id, nombre: j.nombre, bot: esBot(id) })),
    hayBots: ids.some(esBot),
    n: (g.i || 0) + 1, total: g.preguntas?.length || g.cantidad, porNivel: Math.round((g.preguntas?.length || g.cantidad) / 3),
    nivel: p?.nivel || 1, pregunta: p?.q || '', opciones: p?.opciones || [],
    turno: g.fase === 'pregunta' ? { n: g.i + 1, restanMs: Math.max(0, g.hasta - Date.now()) } : null,
    respondieron: Object.keys(g.respuestas || {}),
    correcta: revelar ? p?.correcta : null, respuestas: g.fase === 'resultado' ? g.respuestas : {},
    ganados: g.fase === 'resultado' ? g.ganados : {}, aciertos: g.aciertos || {},
    orden: ordenTrivia(ids, g.aciertos || {}, g.tiempo || {}), banner: g.banner || null,
    fuera: Object.keys(g.fuera || {}),
  }
}

// Anfitrión de «Trivia de menos a más»: todos responden la misma pregunta; gana quien acierta más.
export default function AnfitrionTrivia({ ev, invitados }) {
  const { g, s, listo, cambiar, reloj, limpiar, canal } = useAnfitrion(ev, `sno-trivia-${ev.id}`, INICIAL, {
    publico,
    hola: ({ id, nombre }) => { if (g.current.fuera?.[id]) return; g.current.jugadores[id] = { nombre: primerNombre(nombre) } },
    accion: d => { if (d.tipo === 'responder') responder(d.de, d.opcion) },
    reanudar: () => armar(),
  })
  useRegistrarPartida(ev, s)
  const nombre = id => g.current.jugadores[id]?.nombre || 'Alguien'

  function armar() {
    const x = g.current
    if (x.fase === 'nivel') { const i = x.i; reloj('fase', x.hasta - Date.now(), () => nuevaPregunta(i)) }
    if (x.fase === 'pregunta') {
      const i = x.i
      reloj('fase', x.hasta - Date.now(), () => revelar(i))
      for (const id of Object.keys(x.jugadores).filter(esBot)) {
        if (x.respuestas[id]) continue
        // Un bot acierta menos a medida que sube el nivel
        const p = x.preguntas[x.i]
        reloj(`bot-${id}`, entre(2000, x.seg * 900), () => responder(id, azar() < [0.85, 0.65, 0.45][p.nivel - 1] ? p.correcta : (p.correcta + entre(1, 3)) % 4))
      }
    }
    if (x.fase === 'resultado') { const i = x.i; reloj('fase', PAUSA_RESULTADO, () => siguiente(i)) }
  }
  // Antes de la primera pregunta de cada nivel, un aviso de 4 s
  function avisoNivel() {
    const x = g.current
    x.fase = 'nivel'; x.hasta = Date.now() + PAUSA_NIVEL
    armar()
  }
  function nuevaPregunta(i = g.current.i) {
    const x = g.current
    if (x.i !== i || !['nivel', 'resultado'].includes(x.fase)) return
    x.fase = 'pregunta'; x.respuestas = {}; x.ganados = {}
    x.inicio = Date.now(); x.hasta = x.inicio + x.seg * 1000
    armar()
    listo()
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
    for (const id of Object.keys(x.jugadores)) {
      const r = x.respuestas[id]
      const bien = r?.opcion === p.correcta
      x.ganados[id] = bien ? 1 : 0
      if (bien) { x.aciertos[id] = (x.aciertos[id] || 0) + 1; x.tiempo[id] = (x.tiempo[id] || 0) + r.ms }
    }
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
      const top = ordenTrivia(Object.keys(x.jugadores), x.aciertos, x.tiempo)
      const a = id => x.aciertos[id] || 0
      if (top.length) x.banner = { tipo: 'gano', emoji: '🧠', t: Date.now(), titulo: `¡${nombre(top[0])} gana la trivia!`, frase: `${a(top[0])} de ${x.preguntas.length} aciertos.${top[1] ? ` Segundo lugar: ${nombre(top[1])} (${a(top[1])}).` : ''}` }
    } else {
      x.i += 1
      if (x.preguntas[x.i].nivel !== x.preguntas[x.i - 1].nivel) avisoNivel()
      else { nuevaPregunta(x.i); return }
    }
    listo()
  }

  // Sacar a alguien de la trivia (no vuelve a entrar aunque recargue, hasta que lo vuelvas a meter)
  function sacarJugador(id) {
    const x = g.current
    const n = x.jugadores[id]?.nombre
    if (!n || !window.confirm(`¿Sacar a ${n} de la trivia? Se borran sus aciertos.`)) return
    x.fuera = { ...(x.fuera || {}), [id]: n }
    delete x.jugadores[id]
    for (const k of ['aciertos', 'tiempo', 'respuestas', 'ganados']) if (x[k]) delete x[k][id]
    if (x.yo === id) x.yo = ''
    if (x.fase === 'pregunta' && Object.keys(x.jugadores).length && Object.keys(x.jugadores).every(j => x.respuestas[j])) { revelar(x.i); return }
    if (x.fase !== 'config' && x.fase !== 'fin' && !Object.keys(x.jugadores).length) { limpiar(); x.fase = 'config'; x.banner = null }
    listo()
  }
  const volverAMeter = id => cambiar(x => { delete x.fuera[id] })

  function empezar() {
    const x = g.current
    if (x.yo) x.jugadores[x.yo] = { nombre: primerNombre(invitados.find(i => i.persona_id === x.yo)?.nombre) }
    if (!Object.keys(x.jugadores).length) return
    limpiar()
    Object.assign(x, { partida: semillaMarca(), preguntas: armarPreguntas(x.categoria, x.cantidad, barajar), i: 0, aciertos: {}, tiempo: {}, respuestas: {}, ganados: {}, banner: null })
    avisoNivel()
    listo()
  }

  // Voz: anuncia el nivel y lee cada pregunta
  const dicho = useRef(s.fase === 'pregunta' ? s.i : null)
  useEffect(() => {
    if (s.vozAqui === false) return
    const clave = s.fase === 'pregunta' ? s.i : s.fase === 'nivel' ? `nivel-${s.i}` : s.fase === 'fin' ? 'fin' : dicho.current
    if (clave === dicho.current) return
    dicho.current = clave
    if (s.fase === 'pregunta') hablar(s.preguntas[s.i].q, 'mujer')
    else if (s.fase === 'nivel') { const n = s.preguntas[s.i].nivel; hablar(`Nivel ${n}: ${nivelDe(n).nombre}`, 'mujer') }
    else if (s.fase === 'fin' && s.banner) hablar(s.banner.titulo, 'mujer')
  })

  const jugadores = Object.entries(s.jugadores)
  const sacados = Object.entries(s.fuera || {})
  const listaJugadores = (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {jugadores.map(([id, j]) => <button key={id} onClick={() => sacarJugador(id)} className="inline-flex items-center gap-1 rounded-full border border-slate-200 px-3 py-1.5 text-[14px] font-semibold">{esBot(id) ? '🤖 ' : ''}{j.nombre}<X size={13} className="text-slate-400" /></button>)}
      </div>
      {jugadores.length > 0 && <p className="text-[12px] text-slate-500">Tocá un nombre para sacarlo de la trivia.</p>}
      {sacados.length > 0 && <div className="flex flex-wrap items-center gap-2 text-[13px] text-slate-500">Fuera: {sacados.map(([id, n]) => <button key={id} onClick={() => volverAMeter(id)} className="rounded-full border border-dashed border-slate-300 px-3 py-1 font-semibold">{n} · volver a meter</button>)}</div>}
    </div>
  )
  const urlTv = `${window.location.origin}${import.meta.env.BASE_URL}organizar/tv?e=${ev.id}&t=${encodeURIComponent(ev.titulo || '')}`
  const total = jugadores.length + (s.yo && !s.jugadores[s.yo] ? 1 : 0)

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[30px] font-bold leading-tight tracking-[-0.03em]">Trivia de menos a más</h2>
        <p className="mt-1 text-[15px] text-slate-500">La misma pregunta a todos. Empieza con fáciles, sigue con medias y termina con difíciles. Gana quien acierta más; si empatan, quien respondió más rápido.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <EnVivo conectado={canal.conectado} />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 font-semibold"><Users size={14} />{jugadores.length} {jugadores.length === 1 ? 'jugador' : 'jugadores'}</span>
        {s.tv && s.fase !== 'config' && <ModoTv url={urlTv} />}
      </div>

      {s.fase === 'config' ? (
        <div className="space-y-5">
          <PreguntaTv s={s} cambiar={cambiar} url={urlTv}
            textoTv="Abrí «Modo TV» en la tele: muestra el nivel, la pregunta, las opciones y la tabla."
            textoSinTv="Todo se ve en los teléfonos y el tuyo lee cada pregunta en voz alta." />
          <section className={`${ui.tarjeta} space-y-5`}>
            <Opciones titulo="Categoría" valor={s.categoria} opciones={[TODAS_TRIVIA, ...CATEGORIAS_TRIVIA].map(c => [c.id, c.nombre])} cambiar={v => cambiar(x => { x.categoria = v })} />
            <Opciones titulo="Cantidad de preguntas (un tercio por nivel)" valor={s.cantidad} opciones={CANTIDADES_TRIVIA.map(n => [n, `${n}`])} cambiar={v => cambiar(x => { x.cantidad = v })} />
            <Opciones titulo="Tiempo por pregunta" valor={s.seg} opciones={[[15, '15 s'], [20, '20 s'], [30, '30 s']]} cambiar={v => cambiar(x => { x.seg = v })} />
            <TambienJuego s={s} cambiar={cambiar} invitados={invitados} nota="Si jugás, las preguntas aparecen aquí mismo." />
            <ModoPrueba s={s} cambiar={cambiar} />
          </section>
          {jugadores.length || sacados.length ? listaJugadores
            : <p className="w-full rounded-2xl border border-dashed border-slate-200 p-4 text-center text-[14px] text-slate-500">Todavía nadie entró. Pediles que abran su enlace y toquen «🎮 Juegos».</p>}
          <button onClick={empezar} disabled={total < 1} className={`${ui.btn} h-14 w-full text-base`}><Play size={19} />Empezar la trivia</button>
        </div>
      ) : (
        <ModoJugador terminado={s.fase === 'fin'} activo={!!s.yo} nombre={invitados.find(i => i.persona_id === s.yo)?.nombre?.split(' ')[0]} controles={<>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => cambiar(x => { x.vozAqui = !x.vozAqui })} className={ui.btnMini}>{s.vozAqui ? <><Volume2 size={14} />Voz aquí: sí</> : <><VolumeX size={14} />Voz aquí: no</>}</button>
            {s.fase === 'pregunta' && <button onClick={() => revelar(s.i)} className={ui.btnMini}><SkipForward size={14} />Cerrar pregunta</button>}
            {s.fase === 'resultado' && <button onClick={() => siguiente(s.i)} className={ui.btnMini}><SkipForward size={14} />Siguiente</button>}
            {s.fase !== 'fin' && <button onClick={() => window.confirm('¿Terminar la trivia?') && cambiar(x => { limpiar(); x.fase = 'config'; x.banner = null })} className={ui.btnMini}><Square size={13} />Terminar</button>}
          </div>
          {s.fase !== 'fin' && <div className="rounded-2xl border border-slate-200 p-3"><p className="mb-2 text-[13px] font-bold text-slate-500">👥 Jugadores</p>{listaJugadores}</div>}
          {s.fase === 'fin' && <button onClick={() => cambiar(x => { x.fase = 'config'; x.banner = null })} className={`${ui.btn} w-full`}><RotateCcw size={17} />Jugar otra vez</button>}
        </>}>
          <PartidaTrivia s={publico(s)} yoId={s.yo || null} accion={(tipo, d) => tipo === 'responder' && s.yo && responder(s.yo, d.opcion)} />
        </ModoJugador>
      )}
      <Cartel banner={s.banner} />
    </div>
  )
}
