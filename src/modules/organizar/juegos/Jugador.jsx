import { useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import { carton, modo, letra } from './bingo.js'
import { useCanalJuego } from './canal.js'
import { Bola, Carton, MiniFigura, Cartel, Tablero } from './piezas.jsx'
import PartidaMarca from './JuegoMarca.jsx'
import PartidaImpostor from './JuegoImpostor.jsx'
import PartidaRapido from './JuegoRapido.jsx'
import PartidaTrivia from './JuegoTrivia.jsx'
import PartidaStop from './JuegoStop.jsx'
import PartidaPapa from './JuegoPapa.jsx'
import PartidaMimica from './JuegoMimica.jsx'
import { categoriaImpostor } from './impostor.js'
import { categoriaRapido } from './rapido.js'
import { categoriaTrivia } from './trivia.js'
import { categoria } from './marcas.js'
import { MenuJuegos, DetalleJuego, Portada } from './MenuJuegos.jsx'
import { juegoDe } from './catalogo.js'

// Estado del juego que manda el anfitrión (para invitados y la TV)
export function useEstadoJuego(eventoId, extra = {}) {
  const [estado, setEstado] = useState(null)
  const banner = useRef(null)
  // Si la pantalla cambia de fiesta (TV), no arrastra el juego de la anterior
  useEffect(() => { setEstado(null) }, [eventoId])
  const canal = useCanalJuego(eventoId, {
    ...extra,
    conectado: () => { canal.enviar('pedir', {}); extra.conectado?.() },
    estado: e => {
      // El cartel dura unos segundos desde que llega a cada pantalla
      if (e.banner && e.banner.t !== banner.current?.t) banner.current = { ...e.banner, recibido: Date.now() }
      if (e.banner) e.banner = banner.current
      setEstado(e)
      extra.estado?.(e)
    },
  })
  return { estado, canal }
}

// Invitado: su cartón, la última bola y el botón ¡BINGO!
export default function Jugador({ ev, alJugar }) {
  const yo = (ev.reparto || []).find(p => p.yo)
  const { estado: s, canal } = useEstadoJuego(ev.id, {
    conectado: () => yo && canal.enviar('hola', { id: yo.id, nombre: yo.nombre }),
    aviso: ({ para, texto }) => { if (para === yo?.id) toast(texto, { duration: 5000 }) },
    estado: e => {
      // Si el anfitrión todavía no me tiene en la lista, me presento
      if (yo && !e.jugadores?.some(j => j.id === yo.id)) canal.enviar('hola', { id: yo.id, nombre: yo.nombre })
    },
  })
  const [esperando, setEsperando] = useState(false)
  useEffect(() => { const t = setTimeout(() => setEsperando(true), 3000); return () => clearTimeout(t) }, [])
  // Saludo periódico: por si el anfitrión abrió después
  useEffect(() => {
    if (!yo) return
    const t = setInterval(() => canal.enviar('hola', { id: yo.id, nombre: yo.nombre }), 20000)
    return () => clearInterval(t)
  }, [yo, canal])

  // Menú de juegos: null = lo que mande el anfitrión, 'menu' = lista, o el id de un juego
  const [vista, setVista] = useState(null)
  const activo = s ? s.juego || 'bingo' : null
  useEffect(() => { setVista(null) }, [activo, s?.partida])
  const enPartida = !!s && s.fase !== 'config'  // jugando o en resultados: sin ranking
  useEffect(() => { alJugar?.(enPartida) }, [enPartida]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!yo) return <p className="rounded-2xl border border-slate-200 p-5 text-center text-slate-500">No encontramos tu lugar en este evento.</p>
  const accion = (tipo, datos = {}) => canal.enviar('accion', { tipo, de: yo.id, ...datos })
  const Vista = { marca: PartidaMarca, impostor: PartidaImpostor, rapido: PartidaRapido, trivia: PartidaTrivia, stop: PartidaStop, papa: PartidaPapa, mimica: PartidaMimica }[s?.juego]
  if (s?.fuera?.includes(yo.id)) {
    return <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center"><p className="text-[40px]">👋</p><p className="mt-2 text-[18px] font-bold">El organizador te sacó de este juego</p><p className="mt-1 text-[14px] text-slate-500">Si fue un error, pedile que te vuelva a meter.</p></div>
  }
  if (Vista && s.fase !== 'config') {
    return (
      <>
        <Vista s={s} yoId={yo.id} accion={accion} />
        <Cartel banner={s.banner} />
      </>
    )
  }
  const info = s && INFO[activo]
  if (!s && !esperando) return <div className="grid h-40 place-items-center"><Loader2 className="animate-spin text-slate-400" /></div>
  const enEspera = !s || s.fase === 'config'
  const aviso = !canal.conectado && (
    <p className="mb-3 flex items-center justify-center gap-2 rounded-2xl bg-amber-50 p-3 text-[14px] font-semibold text-amber-800">
      <Loader2 size={15} className="animate-spin" />Conectando con el anfitrión… Si tarda, recargá la página.
    </p>
  )
  if (enEspera && vista && vista !== 'menu') return <>{aviso}<DetalleJuego id={vista} activo={activo} entrar={() => setVista(null)} volver={() => setVista('menu')} /></>
  if (enEspera && (!s || vista === 'menu')) return <>{aviso}<MenuJuegos activo={activo} abrir={setVista} /></>
  if (s.fase === 'config') {
    return (
      <div className="space-y-3">
        <button onClick={() => setVista('menu')} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-slate-500">🎮 Ver todos los juegos</button>
        <Portada j={juegoDe(activo)} />
        <div className="rounded-3xl border border-slate-200 bg-white p-5 text-center">
          <p className="text-[18px] font-bold">{info?.titulo}</p>
          <p className="mt-1 text-[15px] text-slate-500">Ya estás en la sala, {yo.nombre}. Esperá a que el anfitrión empiece.</p>
          {info?.reglas ? <p className="mt-4 rounded-2xl bg-slate-50 p-4 text-left text-[14px] text-slate-600">{info.reglas(s)}</p> : <Reglas s={s} />}
        </div>
      </div>
    )
  }
  return <PartidaBingo s={s} yo={yo} canal={canal} />
}

// Pantalla de espera de cada juego
const INFO = {
  mimica: { emoji: '🎭', titulo: 'Mimos y muecas', reglas: () => 'Se arman dos equipos. En tu turno vas a ver 4 palabras, una a la vez: actuala sin hablar y, cuando tu equipo la adivine, tocá «¡La adivinaron!». Cada palabra dura 10 s. Ronda 1: 4 fáciles; ronda 2: 2 fáciles y 2 difíciles; ronda 3: 4 difíciles. Fácil vale 1 punto, difícil 2. El juez del otro equipo ve las palabras y al final del turno puede corregir.' },
  papa: { emoji: '🥔', titulo: 'Papa caliente', reglas: s => s.modo === 'pelota' ? `Se juega con una pelota de verdad: pásenla en círculo y, antes de pasarla, decí en voz alta algo de la categoría que sale en la pantalla. Tiene una mecha secreta: cuando explota, el que la tiene pierde una vida${s.retos ? ' y le toca un reto' : ''}. Cada quien tiene ${s.vidasIni}; el último en pie gana.` : `La papa va a caer en algún teléfono. Si te llega, decí en voz alta algo de la categoría y tocá a quién se la pasás (no se la podés devolver a quien te la dio). Si te tardás ${8} s, se va sola. Tiene una mecha secreta: al que le explota pierde una vida${s.retos ? ' y le toca un reto' : ''}. Cada quien tiene ${s.vidasIni}; el último en pie gana.` },
  stop: { emoji: '✍️', titulo: 'Bachillerato Stop', reglas: s => `Va a salir una letra y tenés ${s.seg} s para escribir una palabra en cada categoría (${s.cats.join(', ').toLowerCase()}). Si no sabés, tocá «Paso». Si llenás todo, tocá «¡Bachillerato Stop!» y los demás tienen 5 s. Palabra única 10 puntos, repetida 5.` },
  bingo: { emoji: '🎱', titulo: 'Bingo «El que se duerme pierde»' },
  marca: { emoji: '🏷️', titulo: 'Adivina la marca', reglas: s => `Vas a tener una marca secreta (${categoria(s.categoria).nombre.toLowerCase()}): todos la ven menos vos. En tu turno (${s.turnoSeg} s) preguntá cosas de sí o no. Después de ${s.pistaDesde} rondas podés pedir una pista.` },
  impostor: { emoji: '🕵️', titulo: 'El impostor', reglas: s => `Todos van a ver la misma palabra (${categoriaImpostor(s.categoria).nombre.toLowerCase()}) menos uno: el impostor. En tu turno escribí una pista de una palabra y decila en voz alta${s.pistaSeg ? ` (${s.pistaSeg} s)` : ', sin apuro'}. Después de ${s.vueltas} ${s.vueltas === 1 ? 'vuelta' : 'vueltas'}, todos votan quién disimula.` },
  trivia: { emoji: '🧠', titulo: 'Trivia de menos a más', reglas: s => `${s.cantidad} preguntas de ${categoriaTrivia(s.categoria).nombre.toLowerCase()}, ${s.seg} s cada una. Empiezan fáciles y terminan difíciles. Cada acierto suma 1; si hay empate, gana el más rápido.` },
  rapido: { emoji: '⚡', titulo: 'El más rápido', reglas: s => `${s.cantidad} preguntas de ${categoriaRapido(s.categoria).nombre.toLowerCase()}, ${s.seg} s cada una. Acertar da 500 puntos y hasta 500 más por rapidez.` },
}

function Reglas({ s }) {
  return (
    <div className="mt-5 flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-left text-[14px] text-slate-600">
      <MiniFigura id={s.modo} />
      <span>Hay que completar: <b>{modo(s.modo).nombre}</b>. Cuando la completés, tocá <b>¡BINGO!</b> rápido: el que se duerme pierde.{s.premio ? <> Premio: <b>{s.premio}</b>.</> : null}</span>
    </div>
  )
}

// Lo que dice el cantor animador, como globito
export function Comentario({ texto, grande = false }) {
  return (
    <p className={`flex items-start gap-2 rounded-2xl border border-[color:var(--sno-acento)]/40 bg-[color:var(--sno-acento-fondo)] font-semibold text-[color:var(--sno-acento-2)] ${grande ? 'mx-auto mt-6 max-w-5xl p-5 text-3xl' : 'p-3 text-[15px]'}`}>
      <span aria-hidden>🎙️</span><span>{texto}</span>
    </p>
  )
}

export function PartidaBingo({ s, yo, canal, sinCartel = false }) {
  const cart = useMemo(() => carton(s.semilla, yo.id), [s.semilla, yo.id])
  const claveMarcas = `sno-bingo-marcas-${s.partida}-${yo.id}`
  const [marcas, setMarcas] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem(claveMarcas)) || []) } catch { return new Set() }
  })
  useEffect(() => { try { localStorage.setItem(claveMarcas, JSON.stringify([...marcas])) } catch { /* sin memoria */ } }, [marcas, claveMarcas])
  const [enviado, setEnviado] = useState(false)
  // El cantor necesita saber qué marcaste para regañarte si se te pasan números
  useEffect(() => {
    const t = setTimeout(() => canal.enviar('accion', { tipo: 'marcas', de: yo.id, marcas: [...marcas] }), 700)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marcas, yo.id])

  const ultimo = s.cantados[s.cantados.length - 1]
  const castigoHasta = s.castigados?.[yo.id] || 0
  const castigado = castigoHasta > s.cantados.length
  const dormido = s.dormidos?.includes(yo.id)
  const jugando = s.fase === 'jugando'

  function tocar(n) {
    if (castigado) { toast('Estás castigado: no podés marcar por ahora 🚫'); return }
    setMarcas(m => {
      const x = new Set(m)
      if (x.has(n)) x.delete(n)
      else if (s.cantados.includes(n)) x.add(n)
      else { toast(`El ${letra(n)} ${n} todavía no ha salido`, { icon: '🤔' }); return m }
      return x
    })
  }
  function bingo() {
    if (!jugando || castigado || enviado) return
    navigator.vibrate?.(80)
    canal.enviar('bingo', { id: yo.id, nombre: yo.nombre })
    setEnviado(true)
    setTimeout(() => setEnviado(false), 1500)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Bola n={ultimo} />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500">{jugando ? 'Último número' : 'Partida terminada'}</p>
          <p className="flex items-center gap-2 text-[14px] text-slate-500"><MiniFigura id={s.modo} tam={7} />{modo(s.modo).nombre}</p>
          {s.cantados.length > 1 && <p className="mt-1 truncate text-[13px] text-slate-400">Antes: {s.cantados.slice(-6, -1).reverse().map(n => `${letra(n)}${n}`).join(' · ')}</p>}
          {s.premio && <p className="mt-1 text-[13px] font-semibold text-[color:var(--sno-acento-2)]">Premio: {s.premio}</p>}
        </div>
      </div>

      {jugando && s.comentario && s.comentario.n === ultimo && <Comentario texto={s.comentario.texto} />}
      {castigado && <p className="rounded-2xl bg-rose-50 p-3 text-center text-[14px] font-bold text-rose-800">🚫 Castigo por bingo falso: sin marcar {castigoHasta - s.cantados.length === 1 ? 'una ronda más' : `${castigoHasta - s.cantados.length} rondas más`}</p>}
      {dormido && jugando && <p className="rounded-2xl bg-[#232859] p-3 text-center text-[14px] font-bold text-[#d6d9ff]">😴 Te dormiste: esta partida ya no podés ganar. ¡Atento a la próxima!</p>}

      <Carton cart={cart} marcas={marcas} tocar={tocar} bloqueado={castigado || !jugando} />
      {!s.tv && s.cantados.length > 0 && (
        <details className="rounded-2xl border border-slate-200 bg-white p-3">
          <summary className="cursor-pointer text-[14px] font-bold">Ver los {s.cantados.length} números que salieron</summary>
          <div className="mt-3"><Tablero cantados={s.cantados} /></div>
        </details>
      )}

      {jugando ? (
        <button onClick={bingo} disabled={castigado || dormido}
          className="h-20 w-full rounded-3xl bg-[color:var(--sno-acento)] text-[34px] font-black tracking-[-0.02em] text-[#160a05] shadow-[0_8px_30px_rgba(232,103,60,0.45)] transition active:scale-[0.97] disabled:opacity-40">
          {enviado ? '¡Cantado!' : '¡BINGO!'}
        </button>
      ) : (
        <p className="rounded-3xl border border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)] p-5 text-center text-[22px] font-black">🏆 {s.ganador?.id === yo.id ? '¡Ganaste!' : `Ganó ${s.ganador?.nombre || ''}`}</p>
      )}
      <p className="text-center text-[12px] text-slate-400">Marcá vos tus números: la app lleva la cuenta, pero solo gana quien canta a tiempo.</p>
      {!sinCartel && <Cartel banner={s.banner} premio={s.premio} />}
    </div>
  )
}
