import { useEffect, useRef } from 'react'
import { Play, SkipForward, Square, RotateCcw, Users, Vote, Volume2, VolumeX } from 'lucide-react'
import { ui } from '../marca.jsx'
import { CATEGORIAS_IMPOSTOR, TODAS_IMPOSTOR, categoriaImpostor, PISTAS_VAGAS, FRASES_IMPOSTOR_GANA, FRASES_GRUPO_GANA } from './impostor.js'
import { alAzar, barajar, ocultar, semillaMarca } from './marcas.js'
import { hablar } from './canal.js'
import { esBot, azar, entre } from './bots.js'
import { useAnfitrion, primerNombre } from './useAnfitrion.js'
import { Cartel } from './piezas.jsx'
import PartidaImpostor from './JuegoImpostor.jsx'
import { ModoTv, Opciones, EnVivo, PreguntaTv, TambienJuego, ModoPrueba, ModoJugador } from './Anfitrion.jsx'
import { useRegistrarPartida } from './registro.js'

const VOTO_SEG = 40
const ULTIMA_SEG = 20
const INICIAL = { juego: 'impostor', fase: 'config', categoria: 'todas', pistaSeg: 0, vueltas: 2, conIdea: true, tv: false, vozAqui: true, yo: '', jugadores: {}, marcador: {} }

function publico(g) {
  const turno = g.turno && { id: g.turno.id, n: g.turno.n, restanMs: g.turno.hasta ? Math.max(0, g.turno.hasta - Date.now()) : null }
  return {
    juego: 'impostor', partida: g.partida, fase: g.fase, categoria: g.categoria, pistaSeg: g.pistaSeg, vueltas: g.vueltas, tv: !!g.tv,
    jugadores: Object.entries(g.jugadores).map(([id, j]) => ({ id, nombre: j.nombre, bot: esBot(id) })),
    hayBots: Object.keys(g.jugadores).some(esBot), orden: g.orden || [], vuelta: g.vuelta, turno, pistas: g.pistas || [],
    votaron: Object.keys(g.votos || {}), palabra: g.palabra ? ocultar(g.palabra.p) : '', catPalabra: g.palabra?.cat || '',
    idea: g.palabra && g.conIdea !== false ? ocultar(g.palabra.idea) : '',
    impostor: g.impostor ? ocultar(g.impostor) : '', opciones: g.fase === 'ultima' ? g.opciones : [],
    resultado: g.fase === 'fin' ? g.resultado : null, marcador: g.marcador || {}, banner: g.banner || null,
  }
}

// Anfitrión de «El impostor»: reparte la palabra, lleva los turnos de pistas, la votación y el final.
export default function AnfitrionImpostor({ ev, invitados }) {
  const { g, s, listo, cambiar, reloj, limpiar, canal } = useAnfitrion(ev, `sno-impostor-${ev.id}`, INICIAL, {
    publico,
    hola: ({ id, nombre }) => { g.current.jugadores[id] = { nombre: primerNombre(nombre) } },
    accion: d => accion(d),
    reanudar: () => armarFase(),
  })
  useRegistrarPartida(ev, s)
  const nombre = id => g.current.jugadores[id]?.nombre || 'Alguien'

  // ── Turnos de pistas ──
  function nuevoTurno() {
    const x = g.current
    const id = x.orden[x.idx]
    // Sin tiempo (0): el turno pasa cuando escribe su pista y toca «Listo»
    x.turno = { id, n: (x.turno?.n || 0) + 1, hasta: x.pistaSeg ? Date.now() + x.pistaSeg * 1000 : null }
    armarFase()
  }
  function armarFase() {
    const x = g.current
    if (!x.turno || !['pistas', 'votacion', 'ultima'].includes(x.fase)) return
    const n = x.turno.n
    const falta = x.turno.hasta ? x.turno.hasta - Date.now() : Infinity
    if (x.fase === 'pistas') {
      if (x.turno.hasta) reloj('fase', falta, () => finTurno(n))
      if (esBot(x.turno.id)) reloj('bot', Math.min(falta - 500, entre(2500, 5000)), () => accion({ tipo: 'pista', de: x.turno.id, texto: pistaBot(x.turno.id) }))
    }
    if (x.fase === 'votacion') {
      reloj('fase', falta, () => cerrarVotacion(n))
      for (const id of x.orden.filter(esBot)) if (!x.votos[id]) reloj(`voto-${id}`, entre(2000, 8000), () => accion({ tipo: 'votar', de: id, id: votoBot(id) }))
    }
    if (x.fase === 'ultima') {
      reloj('fase', falta, () => resolverUltima(n, null))
      if (esBot(x.impostor)) reloj('bot', entre(3000, 7000), () => accion({ tipo: 'adivinar', de: x.impostor, opcion: azar() < 0.35 ? x.palabra.p : alAzar(x.opciones.filter(o => o !== x.palabra.p)) }))
    }
  }
  function pistaBot(id) {
    const x = g.current
    if (id === x.impostor) return alAzar(PISTAS_VAGAS)
    const usadas = x.pistas.map(p => p.texto)
    const libres = x.palabra.c.filter(c => !usadas.includes(c))
    return alAzar(libres.length ? libres : x.palabra.c)
  }
  function votoBot(id) {
    const x = g.current
    const otros = x.orden.filter(o => o !== id)
    if (id !== x.impostor && azar() < 0.45) return x.impostor
    return alAzar(otros.filter(o => o !== x.impostor).length && id === x.impostor ? otros.filter(o => o !== x.impostor) : otros)
  }
  function finTurno(n) {
    const x = g.current
    if (x.fase !== 'pistas' || x.turno.n !== n) return
    x.idx += 1
    if (x.idx >= x.orden.length) { x.idx = 0; x.vuelta += 1 }
    if (x.vuelta > x.vueltas) votacion()
    else nuevoTurno()
    listo()
  }

  // ── Votación ──
  function votacion() {
    const x = g.current
    x.fase = 'votacion'; x.votos = {}
    x.turno = { id: null, n: x.turno.n + 1, hasta: Date.now() + VOTO_SEG * 1000 }
    armarFase()
  }
  function cerrarVotacion(n) {
    const x = g.current
    if (x.fase !== 'votacion' || x.turno.n !== n) return
    const conteo = {}
    for (const a of Object.values(x.votos)) conteo[a] = (conteo[a] || 0) + 1
    const max = Math.max(0, ...Object.values(conteo))
    const masVotados = Object.keys(conteo).filter(id => conteo[id] === max)
    if (!max || masVotados.length > 1) {
      finalizar('impostor', '¡Empate en la votación!', `${nombre(x.impostor)} se salvó disimulando. ${alAzar(FRASES_IMPOSTOR_GANA)}`)
    } else if (masVotados[0] === x.impostor) {
      x.fase = 'ultima'
      const cat = CATEGORIAS_IMPOSTOR.find(c => c.nombre === x.palabra.cat)
      x.opciones = barajar([x.palabra.p, ...barajar(cat.palabras.map(w => w.p).filter(w => w !== x.palabra.p)).slice(0, 5)])
      x.turno = { id: x.impostor, n: x.turno.n + 1, hasta: Date.now() + ULTIMA_SEG * 1000 }
      armarFase()
    } else {
      finalizar('impostor', `¡Expulsaron a ${nombre(masVotados[0])}… y no era!`, `Quien disimulaba era ${nombre(x.impostor)}. ${alAzar(FRASES_IMPOSTOR_GANA)}`)
    }
    listo()
  }
  function resolverUltima(n, opcion) {
    const x = g.current
    if (x.fase !== 'ultima' || x.turno.n !== n) return
    if (opcion === x.palabra.p) finalizar('impostor', `¡${nombre(x.impostor)} se salvó!`, `Cayó en la votación, pero adivinó la palabra «${x.palabra.p}».`)
    else finalizar('grupo', `¡Descubrieron a ${nombre(x.impostor)}!`, `${opcion ? `Dijo «${opcion}», pero era` : 'No alcanzó a contestar. Era'} «${x.palabra.p}». ${alAzar(FRASES_GRUPO_GANA)}`)
    listo()
  }
  function finalizar(ganador, titulo, frase) {
    const x = g.current
    limpiar()
    x.fase = 'fin'
    x.resultado = { ganador, votos: { ...(x.votos || {}) } }
    if (ganador === 'grupo') for (const id of x.orden) { if (id !== x.impostor) x.marcador[id] = (x.marcador[id] || 0) + 1 }
    else x.marcador[x.impostor] = (x.marcador[x.impostor] || 0) + 3
    x.banner = { tipo: ganador === 'grupo' ? 'adivino' : 'ultimo', emoji: ganador === 'grupo' ? '🎉' : '🕵️', t: Date.now(), titulo, frase }
  }

  function accion({ tipo, de, id, texto, opcion }) {
    const x = g.current
    if (tipo === 'pista' && x.fase === 'pistas' && de === x.turno.id) {
      x.pistas.push({ id: de, texto: (texto || '').trim().slice(0, 30), vuelta: x.vuelta })
      finTurno(x.turno.n)
      return
    }
    if (tipo === 'votar' && x.fase === 'votacion' && x.orden.includes(de) && x.orden.includes(id) && id !== de) {
      x.votos[de] = id
      if (x.orden.every(o => x.votos[o])) { cerrarVotacion(x.turno.n); return }
      listo()
      return
    }
    if (tipo === 'adivinar' && x.fase === 'ultima' && de === x.impostor) resolverUltima(x.turno.n, opcion)
  }

  function empezar() {
    const x = g.current
    if (x.yo) x.jugadores[x.yo] = { nombre: primerNombre(invitados.find(i => i.persona_id === x.yo)?.nombre) }
    const ids = Object.keys(x.jugadores)
    if (ids.length < 3) return
    const cat = x.categoria === 'todas' ? alAzar(CATEGORIAS_IMPOSTOR) : categoriaImpostor(x.categoria)
    const w = alAzar(cat.palabras)
    limpiar()
    Object.assign(x, {
      fase: 'pistas', partida: semillaMarca(), orden: barajar(ids), idx: 0, vuelta: 1, pistas: [], votos: {}, banner: null,
      palabra: { p: w.p, c: w.c, idea: w.idea, cat: cat.nombre }, impostor: alAzar(ids), resultado: null, turno: null,
    })
    nuevoTurno()
    listo()
  }

  // Voz: anuncia turnos, la votación y el final
  const dicho = useRef({ n: s.turno?.n, banner: s.banner?.t })
  useEffect(() => {
    const d = dicho.current
    if (s.vozAqui !== false && s.fase !== 'config') {
      if (s.banner && s.banner.t !== d.banner) hablar(`${s.banner.titulo} ${s.banner.frase}`, 'mujer')
      else if (s.turno && s.turno.n !== d.n) hablar(s.fase === 'votacion' ? '¡A votar! ¿Quién es el impostor?' : s.fase === 'ultima' ? `¡Descubrieron a ${nombre(s.impostor)}!` : `Turno de ${nombre(s.turno.id)}`, 'mujer')
    }
    dicho.current = { n: s.turno?.n, banner: s.banner?.t }
  })

  const jugadores = Object.entries(s.jugadores)
  const urlTv = `${window.location.origin}${import.meta.env.BASE_URL}organizar/tv?e=${ev.id}&t=${encodeURIComponent(ev.titulo || "")}`
  const total = jugadores.length + (s.yo && !s.jugadores[s.yo] ? 1 : 0)
  const accionYo = (tipo, datos = {}) => accion({ tipo, de: s.yo, ...datos })

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[30px] font-bold leading-tight tracking-[-0.03em]">El impostor</h2>
        <p className="mt-1 text-[15px] text-slate-500">Todos ven la misma palabra menos uno: el impostor. Cada uno da una pista y al final votan quién disimula.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <EnVivo conectado={canal.conectado} />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 font-semibold"><Users size={14} />{jugadores.length} {jugadores.length === 1 ? 'jugador' : 'jugadores'}</span>
        {s.tv && s.fase !== 'config' && <ModoTv url={urlTv} />}
      </div>

      {s.fase === 'config' ? (
        <div className="space-y-5">
          <PreguntaTv s={s} cambiar={cambiar} url={urlTv}
            textoTv="Abrí «Modo TV» en la tele: muestra turnos, pistas y votación, nunca la palabra ni al impostor."
            textoSinTv="Todo se ve en los teléfonos y el tuyo anuncia en voz alta los turnos y la votación." />
          <section className={`${ui.tarjeta} space-y-5`}>
            <Opciones titulo="Categoría" valor={s.categoria} opciones={[TODAS_IMPOSTOR, ...CATEGORIAS_IMPOSTOR].map(c => [c.id, c.nombre])} cambiar={v => cambiar(x => { x.categoria = v })} />
            <Opciones titulo="Tiempo para cada pista" valor={s.pistaSeg} opciones={[[0, 'Sin tiempo'], [10, '10 s'], [15, '15 s'], [20, '20 s']]} cambiar={v => cambiar(x => { x.pistaSeg = v })} />
            <Opciones titulo="Vueltas de pistas antes de votar" valor={s.vueltas} opciones={[[1, '1 vuelta'], [2, '2 vueltas'], [3, '3 vueltas']]} cambiar={v => cambiar(x => { x.vueltas = v })} />
            <Opciones titulo="Idea vaga para el impostor" valor={s.conIdea !== false} opciones={[[true, 'Sí, una pista general'], [false, 'No, solo la categoría']]} cambiar={v => cambiar(x => { x.conIdea = v })} />
            <p className="-mt-3 text-[12px] text-slate-500">Ejemplo: si la palabra es «Guitarra», el impostor ve «Algo que suena».</p>
            <TambienJuego s={s} cambiar={cambiar} invitados={invitados} nota="Si jugás, tu palabra aparece tapada aquí mismo." />
            <ModoPrueba s={s} cambiar={cambiar} />
          </section>
          <div className="flex flex-wrap gap-2">
            {jugadores.length ? jugadores.map(([id, j]) => <span key={id} className="rounded-full border border-slate-200 px-3 py-1.5 text-[14px] font-semibold">{esBot(id) ? '🤖 ' : ''}{j.nombre}{s.marcador[id] ? ` · ${s.marcador[id]} pts` : ''}</span>)
              : <p className="w-full rounded-2xl border border-dashed border-slate-200 p-4 text-center text-[14px] text-slate-500">Todavía nadie entró. Pediles que abran su enlace y toquen «🎮 Juegos».</p>}
          </div>
          <button onClick={empezar} disabled={total < 3} className={`${ui.btn} h-14 w-full text-base`}><Play size={19} />Repartir palabras y empezar</button>
          <p className="text-center text-[12px] text-slate-500">Se necesitan al menos 3 jugadores.{Object.keys(s.marcador).length ? ' El marcador se suma ronda a ronda.' : ''}</p>
          {Object.keys(s.marcador).length > 0 && <button onClick={() => window.confirm('¿Borrar el marcador de la noche?') && cambiar(x => { x.marcador = {} })} className={ui.btnMini}>Borrar marcador</button>}
        </div>
      ) : (
        <ModoJugador terminado={s.fase === 'fin'} activo={!!s.yo} nombre={invitados.find(i => i.persona_id === s.yo)?.nombre?.split(' ')[0]} controles={<>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => cambiar(x => { x.vozAqui = !x.vozAqui })} className={ui.btnMini}>{s.vozAqui ? <><Volume2 size={14} />Voz aquí: sí</> : <><VolumeX size={14} />Voz aquí: no</>}</button>
            {s.fase === 'pistas' && <button onClick={() => finTurno(s.turno.n)} className={ui.btnMini}><SkipForward size={14} />Pasar turno</button>}
            {s.fase === 'pistas' && <button onClick={() => { votacion(); listo() }} className={ui.btnMini}><Vote size={14} />Votar ya</button>}
            {s.fase !== 'fin' && <button onClick={() => window.confirm('¿Terminar la ronda sin resultado?') && cambiar(x => { limpiar(); x.fase = 'config'; x.banner = null })} className={ui.btnMini}><Square size={13} />Terminar</button>}
          </div>
          {s.fase === 'fin' && <button onClick={() => cambiar(x => { x.fase = 'config'; x.banner = null })} className={`${ui.btn} w-full`}><RotateCcw size={17} />Otra ronda</button>}
        </>}>
          <PartidaImpostor s={publico(s)} yoId={s.yo || null} accion={accionYo} puedeVerSecreto={!s.yo} />
        </ModoJugador>
      )}
      <Cartel banner={s.banner} />
    </div>
  )
}
