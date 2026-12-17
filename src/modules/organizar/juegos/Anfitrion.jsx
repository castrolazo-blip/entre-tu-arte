import { useEffect, useReducer, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Play, Pause, Tv, Copy, Check, RotateCcw, Square, Volume2, VolumeX, Users, Bot, Settings2, X } from 'lucide-react'
import { ui, Marca } from '../marca.jsx'
import { MODOS, modo, carton, completo, bolsaNueva, semillaNueva, FRASES_DORMIDO, FRASES_FALSO, fraseAlAzar, letra } from './bingo.js'
import { useCanalJuego, hablar, textoBola, conectarTv, usePantallaEncendida } from './canal.js'
import { Bola, Tablero, MiniFigura, Cartel, ElegirVoz } from './piezas.jsx'
import { PartidaBingo, Comentario } from './Jugador.jsx'
import { NOMBRES_BOT, esBot, idBot, azar, entre } from './bots.js'
import { useRegistrarPartida } from './registro.js'
import { PERSONALIDADES, comentar, faltantes, fraseEvento } from './cantor.js'

// Margen por la demora de la red: el aviso del invitado tarda un poco en llegar
const MARGEN_RED = 800
const CONFIG_INICIAL = {
  modo: 'horizontal', premio: '', velocidad: 5, auto: false, voz: 'mujer', vozAqui: true, tv: false,
  ventanaSeg: 5, castigo: true, frasesDormido: '', frasesFalso: '', yo: '', cantor: 'educadito',
}

const clave = id => `sno-bingo-${id}`
function leer(id) {
  try { const g = JSON.parse(localStorage.getItem(clave(id))); if (g?.fase) return g } catch { /* sin memoria */ }
  return { ...CONFIG_INICIAL, fase: 'config', jugadores: {}, cantados: [] }
}

// Lo que ven los demás: sin la bolsa ni los relojes secretos
function publico(g) {
  return {
    juego: 'bingo', partida: g.partida, fase: g.fase, modo: g.modo, premio: g.premio, semilla: g.semilla,
    cantados: g.cantados, ganador: g.ganador || null, banner: g.banner || null, castigados: g.castigados || {},
    dormidos: Object.keys(g.dormidos || {}), voz: g.voz, cantor: g.cantor || 'educadito', comentario: g.comentario || null, tv: !!g.tv, velocidad: g.velocidad, auto: g.auto,
    jugadores: Object.entries(g.jugadores || {}).map(([id, j]) => ({ id, nombre: j.nombre, bot: esBot(id) })),
  }
}

const conPersonalidad = s => (s.cantor || 'educadito') !== 'no'
// Frase del cartel (bingo falso / se durmió): las propias del anfitrión mandan; si no, las del cantor
function fraseDe(s, tipo, n) {
  const propias = tipo === 'falso' ? s.frasesFalso : s.frasesDormido
  if ((propias || '').trim() || !conPersonalidad(s)) return fraseAlAzar(frases(propias, tipo === 'falso' ? FRASES_FALSO : FRASES_DORMIDO), n)
  s.memoria ||= { usadas: [], ultimos: [] }
  return fraseEvento(s.cantor, tipo, n, s.memoria)
}

// Lleva la cuenta de cada jugador y, cada 3 a 5 bolitas, devuelve un comentario del cantor
function animar(s, n) {
  s.rachas ||= {}
  const figuras = modo(s.modo).figuras
  const info = {}
  const viejos = new Set(s.cantados.slice(0, -2))
  for (const [id, j] of Object.entries(s.jugadores)) {
    const cart = carton(s.semilla, id)
    const nums = cart.flat().filter(Boolean)
    const r = s.rachas[id] ||= { racha: 0, sequia: 0 }
    if (nums.includes(n)) { r.racha++; r.sequia = 0 } else { r.racha = 0; r.sequia++ }
    const faltan = faltantes(cart, s.cantados, figuras)
    const m = s.marcas?.[id]
    const sinMarcar = m ? nums.filter(x => viejos.has(x) && !m.includes(x)).length : 0
    info[id] = { nombre: j.nombre, faltan, sinMarcar, racha: r.racha, sequia: r.sequia, activo: faltan > 0 && !s.dormidos?.[id] }
  }
  if (!conPersonalidad(s) || s.cantados.length < (s.proxComentario || 4)) return null
  s.proxComentario = s.cantados.length + entre(3, 5)
  s.memoria ||= { usadas: [], ultimos: [] }
  const c = comentar(s.cantor, info, s.memoria)
  if (c) { s.comentario = { texto: c.texto, tipo: c.tipo, n, t: Date.now() }; if (c.tipo === 'racha') s.rachas[c.id].racha = 0 }
  return c?.texto || null
}

const primerNombre = s => (s || '').trim().split(/\s+/)[0] || 'Alguien'
const frases = (propias, base) => { const l = (propias || '').split('\n').map(x => x.trim()).filter(Boolean); return l.length ? l : base }

// Anfitrión del Bingo «El que se duerme pierde»: es la autoridad del juego.
export default function Anfitrion({ ev, invitados = [] }) {
  const g = useRef(null)
  if (!g.current) g.current = leer(ev.id)
  const [, render] = useReducer(x => x + 1, 0)
  const relojes = useRef({})

  const canal = useCanalJuego(ev.id, {
    conectado: () => emitir(),
    pedir: () => emitir(),
    hola: ({ id, nombre }) => {
      if (!id) return
      const j = g.current.jugadores
      const nuevo = !j[id]
      j[id] = { nombre: primerNombre(nombre) }
      if (g.current.fase === 'jugando') revisar([id])
      guardar()
      if (nuevo) render()
      emitir()
    },
    bingo: ({ id, nombre }) => reclamar(id, nombre),
    accion: d => { if (d.tipo === 'marcas' && d.de) { g.current.marcas ||= {}; g.current.marcas[d.de] = d.marcas || [] } },
  })

  function guardar() { try { localStorage.setItem(clave(ev.id), JSON.stringify(g.current)) } catch { /* sin memoria */ } }
  function emitir() { canal.enviar('estado', publico(g.current)) }
  function cambiar(fn) { fn(g.current); guardar(); render(); emitir() }

  function cartel(tipo, titulo, frase) {
    g.current.banner = { tipo, titulo, frase, t: Date.now() }
    if (g.current.vozAqui) hablar(tipo === 'gano' ? `¡Bingo! ${titulo}` : conPersonalidad(g.current) && frase ? `${titulo} ${frase}` : titulo, g.current.voz === 'no' ? 'mujer' : g.current.voz)
  }

  // ¿Alguien acaba de completar la figura? Empieza su reloj secreto.
  function revisar(ids) {
    const s = g.current
    s.ventanas ||= {}; s.dormidos ||= {}
    for (const id of ids || Object.keys(s.jugadores)) {
      if (s.ventanas[id] || s.dormidos[id]) continue
      if (!completo(carton(s.semilla, id), s.cantados, s.modo)) continue
      s.ventanas[id] = Date.now() + s.ventanaSeg * 1000 + MARGEN_RED
      armar(id)
      // Un bot canta a tiempo 4 de cada 10 veces; las otras se duerme
      if (esBot(id) && azar() < 0.4) relojes.current[`${id}:canta`] = setTimeout(() => reclamar(id), entre(900, s.ventanaSeg * 1000 - 400))
    }
  }
  function armar(id) {
    clearTimeout(relojes.current[id])
    const falta = g.current.ventanas[id] - Date.now()
    relojes.current[id] = setTimeout(() => vencer(id), Math.max(0, falta))
  }
  function vencer(id) {
    const s = g.current
    if (!s.ventanas?.[id] || s.fase !== 'jugando') return
    delete s.ventanas[id]
    s.dormidos[id] = true
    const n = s.jugadores[id]?.nombre || 'Alguien'
    cartel('dormido', `¡${n} se durmió y perdió!`, fraseDe(s, 'dormido', n))
    guardar(); render(); emitir()
  }

  function reclamar(id, nombre) {
    const s = g.current
    if (!id || s.fase !== 'jugando') return
    if (!s.jugadores[id]) s.jugadores[id] = { nombre: primerNombre(nombre) }
    const n = s.jugadores[id].nombre
    if ((s.castigados?.[id] || 0) > s.cantados.length) return
    if (s.dormidos?.[id]) { canal.enviar('aviso', { para: id, texto: 'Ya se te pasó: te dormiste 😴. Seguí jugando por la próxima.' }); return }
    const vale = s.ventanas?.[id] ? Date.now() <= s.ventanas[id] : completo(carton(s.semilla, id), s.cantados, s.modo)
    if (vale) {
      s.fase = 'fin'; s.auto = false
      s.ganador = { id, nombre: n }
      for (const t of Object.values(relojes.current)) clearTimeout(t)
      s.ventanas = {}
      cartel('gano', `¡${n} ganó!`, s.premio ? 'Cantó a tiempo. ¡El que se duerme pierde!' : 'Cantó a tiempo y se lleva la gloria.')
    } else {
      s.castigados ||= {}
      if (s.castigo) s.castigados[id] = s.cantados.length + 2
      const f = fraseDe(s, 'falso', n)
      cartel('falso', `¡Bingo falso de ${n}!`, s.castigo ? `${f} Se queda dos rondas sin marcar.` : f)
    }
    guardar(); render(); emitir()
  }

  function cantar() {
    const s = g.current
    if (s.fase !== 'jugando') return
    if (!s.bolsa?.length) { s.auto = false; guardar(); render(); emitir(); return }
    const n = s.bolsa.pop()
    s.cantados.push(n)
    const antes = Object.keys(s.ventanas || {}).length
    revisar()
    // El cantor comenta cada 3 a 5 bolitas (nunca justo cuando alguien completó: sería delatarlo)
    const dicho = Object.keys(s.ventanas || {}).length === antes ? animar(s, n) : null
    if (s.vozAqui && s.voz !== 'no') hablar(dicho ? `${textoBola(n)}. ${dicho}` : textoBola(n), s.voz)
    // A veces un bot se emociona y canta bingo falso (una vez por partida)
    s.botFalso ||= {}
    for (const id of Object.keys(s.jugadores).filter(esBot)) {
      if (s.botFalso[id] || s.dormidos[id] || s.ventanas[id] || (s.castigados?.[id] || 0) > s.cantados.length) continue
      if (s.cantados.length > 4 && azar() < 0.03) { s.botFalso[id] = true; relojes.current[`${id}:falso`] = setTimeout(() => reclamar(id), entre(800, 2000)) }
    }
    guardar(); render(); emitir()
  }

  function empezar() {
    cambiar(s => {
      for (const t of Object.values(relojes.current)) clearTimeout(t)
      Object.assign(s, {
        fase: 'jugando', semilla: semillaNueva(), bolsa: bolsaNueva(), cantados: [], ganador: null, banner: null,
        ventanas: {}, dormidos: {}, castigados: {}, botFalso: {},
        rachas: {}, marcas: {}, comentario: null, proxComentario: entre(3, 5), memoria: { usadas: [], ultimos: [] },
      })
      s.partida = s.semilla
      if (s.yo) s.jugadores[s.yo] = { nombre: primerNombre(invitados.find(i => i.persona_id === s.yo)?.nombre || s.jugadores[s.yo]?.nombre) }
    })
    if (g.current.vozAqui && g.current.voz !== 'no') hablar(`Empieza el bingo. Modalidad: ${modo(g.current.modo).nombre}`, g.current.voz)
  }
  function terminar() {
    if (!window.confirm('¿Terminar la partida sin ganador?')) return
    cambiar(s => { s.fase = 'config'; s.auto = false; s.cantados = []; s.banner = null; s.ventanas = {} })
  }

  // Al volver a abrir el panel: rearmar los relojes que quedaron corriendo
  useEffect(() => {
    const s = g.current
    if (s.fase === 'jugando') for (const id of Object.keys(s.ventanas || {})) armar(id)
    const r = relojes.current
    return () => { for (const t of Object.values(r)) clearTimeout(t) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Cantor automático
  const s = g.current
  useRegistrarPartida(ev, s)
  usePantallaEncendida(s.fase === 'jugando')
  useEffect(() => {
    if (s.fase !== 'jugando' || !s.auto) return
    const t = setInterval(cantar, s.velocidad * 1000)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.fase, s.auto, s.velocidad])

  // Las voces del navegador cargan tarde
  useEffect(() => { window.speechSynthesis?.getVoices() }, [])

  const jugadores = Object.entries(s.jugadores || {})
  const urlTv = `${window.location.origin}${import.meta.env.BASE_URL}organizar/tv?e=${ev.id}&t=${encodeURIComponent(ev.titulo || "")}`

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[30px] font-bold leading-tight tracking-[-0.03em]">Bingo «El que se duerme pierde»</h2>
        <p className="mt-1 text-[15px] text-slate-500">Cada invitado juega desde su teléfono con su enlace (tarjeta «🎮 Juegos»). Si completa la figura y no canta ¡BINGO! a tiempo, pierde.</p>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <EnVivo conectado={canal.conectado} />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 font-semibold"><Users size={14} />{jugadores.length} {jugadores.length === 1 ? 'jugador' : 'jugadores'}</span>
        {s.tv && s.fase !== 'config' && <ModoTv url={urlTv} />}
      </div>

      {s.fase === 'config' && <Configurar s={s} cambiar={cambiar} empezar={empezar} jugadores={jugadores} urlTv={urlTv} invitados={invitados} />}
      {s.fase !== 'config' && (
        <ModoJugador activo={!!(s.yo && s.jugadores[s.yo])} nombre={s.jugadores[s.yo]?.nombre} terminado={s.fase === 'fin'}
          extra={s.fase === 'jugando' && (s.cantados?.length || 0) < 75 && (
            <div className="grid grid-cols-2 gap-2">
              {!s.auto && <button onClick={cantar} className={`${ui.btnSuave} h-12`}>🎱 Cantar número</button>}
              <button onClick={() => cambiar(x => { x.auto = !x.auto })} className={`${ui.btnSuave} h-12 ${s.auto ? 'col-span-2' : ''}`}>{s.auto ? <><Pause size={16} />Pausar automático</> : <><Play size={16} />Automático</>}</button>
            </div>
          )}
          controles={<Partida s={s} cambiar={cambiar} cantar={cantar} terminar={terminar} jugadores={jugadores} juego={!!s.yo}
            nueva={() => cambiar(x => { x.fase = 'config'; x.banner = null; x.cantados = [] })} />}>
          {s.yo && s.jugadores[s.yo] && (
            <PartidaBingo s={publico(s)} yo={{ id: s.yo, nombre: s.jugadores[s.yo].nombre }} sinCartel
              canal={{ enviar: (e, p) => { if (e === 'bingo') reclamar(p.id, p.nombre); else if (e === 'accion' && p.tipo === 'marcas') { g.current.marcas ||= {}; g.current.marcas[p.de] = p.marcas } } }} />
          )}
        </ModoJugador>
      )}
      <Cartel banner={s.banner} premio={s.premio} />
    </div>
  )
}

export function EnVivo({ conectado }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold ${conectado ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
      <span className={`h-2 w-2 rounded-full ${conectado ? 'bg-emerald-500' : 'bg-amber-500'}`} />{conectado ? 'En vivo' : 'Conectando…'}
    </span>
  )
}

export function ModoTv({ url }) {
  const [ok, setOk] = useState(false)
  const [abierto, setAbierto] = useState(false)
  async function copiar() {
    try { await navigator.clipboard.writeText(url); setOk(true); setTimeout(() => setOk(false), 2000) }
    catch { toast(url, { duration: 8000 }) }
  }
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      <button onClick={() => setAbierto(true)} className={ui.btnMini}><Tv size={14} />Conectar TV</button>
      <a href={url} target="_blank" rel="noreferrer" className={ui.btnMini}><Tv size={14} />Abrir aquí</a>
      <button onClick={copiar} className={ui.btnMini}>{ok ? <Check size={14} /> : <Copy size={14} />}{ok ? 'Copiado' : 'Copiar enlace TV'}</button>
      {abierto && <ConectarTv url={url} cerrar={() => setAbierto(false)} />}
    </span>
  )
}

// Ventana «Conectar TV»: la tele muestra 4 números en entretuarte.com/tv y aquí se escriben
function ConectarTv({ url, cerrar }) {
  const [codigo, setCodigo] = useState('')
  const [estado, setEstado] = useState(null) // null | 'buscando' | 'no'
  const [qr, setQr] = useState(null)
  const eventoId = new URL(url).searchParams.get('e')
  const titulo = new URL(url).searchParams.get('t') || ''
  const corto = `${window.location.host.replace(/^www\./, '')}${import.meta.env.BASE_URL}tv`
  async function conectar(e) {
    e.preventDefault()
    if (codigo.length !== 4) return
    setEstado('buscando')
    if (await conectarTv(codigo, eventoId, titulo)) { toast.success('¡TV conectada! 📺'); cerrar() }
    else setEstado('no')
  }
  async function verQr() {
    try { const { toDataURL } = await import('qrcode'); setQr(await toDataURL(url, { width: 480, margin: 2 })) }
    catch { toast.error('No se pudo hacer el código QR') }
  }
  return (
    <div role="dialog" aria-label="Conectar TV" onClick={cerrar} className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/80 p-5">
      <div onClick={e => e.stopPropagation()} className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-[20px] font-bold">📺 Conectar la TV</p>
        <ol className="mt-3 space-y-3 text-[15px]">
          <li><b>1.</b> En el navegador de la tele escribí:
            <span className="mt-1.5 block rounded-2xl bg-slate-50 py-3 text-center text-[24px] font-black tracking-[-0.01em] text-[color:var(--sno-acento-2)]">{corto}</span></li>
          <li><b>2.</b> Va a salir un código de 4 números. Escribilo aquí:</li>
        </ol>
        <form onSubmit={conectar} className="mt-3 flex gap-2">
          <input autoFocus inputMode="numeric" pattern="[0-9]*" maxLength={4} placeholder="0000" value={codigo}
            onChange={e => { setCodigo(e.target.value.replace(/\D/g, '').slice(0, 4)); setEstado(null) }}
            className={`${ui.campo} min-w-0 flex-1 text-center text-[28px] font-black tracking-[0.3em]`} />
          <button disabled={codigo.length !== 4 || estado === 'buscando'} className={`${ui.btn} h-12 shrink-0`}>{estado === 'buscando' ? 'Buscando…' : 'Conectar'}</button>
        </form>
        {estado === 'no' && <p className="mt-2 text-[13px] font-semibold text-rose-600">No encontré esa tele. Revisá el código y que la pantalla siga abierta.</p>}
        <p className="mt-3 text-[12px] text-slate-500">Después, en la tele: «Pantalla completa» y «Activar voz». La tele queda conectada a este evento para todos los juegos.</p>
        <details className="mt-3" onToggle={e => e.currentTarget.open && !qr && verQr()}>
          <summary className="cursor-pointer text-[13px] font-semibold text-slate-500">¿Usás una tablet o un teléfono conectado a la tele? Escaneá un QR</summary>
          {qr && <img src={qr} alt="Código QR del enlace de la TV" className="mx-auto mt-3 w-full max-w-[220px] rounded-2xl bg-[#ffffff]" />}
        </details>
        <button onClick={cerrar} className={`${ui.btnSuave} mt-4 h-11 w-full`}>Cerrar</button>
      </div>
    </div>
  )
}

export function Opciones({ titulo, valor, opciones, cambiar }) {
  return (
    <div>
      <p className="mb-2 text-[13px] font-bold text-slate-500">{titulo}</p>
      <div className="flex flex-wrap gap-2">
        {opciones.map(([v, t]) => (
          <button key={String(v)} onClick={() => cambiar(v)}
            className={`h-11 rounded-2xl border px-4 text-[15px] font-semibold transition ${valor === v ? 'border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)] text-[color:var(--sno-acento-2)]' : 'border-slate-200 bg-white text-slate-600'}`}>{t}</button>
        ))}
      </div>
    </div>
  )
}

// Primera pregunta de cada juego: ¿se juega con tele o solo con los teléfonos?
export function PreguntaTv({ s, cambiar, url, textoTv, textoSinTv }) {
  const elegir = v => cambiar(x => { x.tv = v; if (!v) x.vozAqui = true })
  return (
    <section className={ui.tarjeta}>
      <p className="text-[18px] font-bold">¿Hay TV?</p>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        {[[true, '📺', 'Sí, hay TV'], [false, '📱', 'No hay TV']].map(([v, icono, texto]) => (
          <button key={String(v)} onClick={() => elegir(v)}
            className={`flex h-20 flex-col items-center justify-center rounded-2xl border-2 text-[16px] font-bold transition ${!!s.tv === v ? 'border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)] text-[color:var(--sno-acento-2)]' : 'border-slate-200 bg-white text-slate-600'}`}>
            <span className="text-[26px] leading-none">{icono}</span><span className="mt-1">{texto}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-[13px] text-slate-500">{s.tv ? textoTv : textoSinTv}</p>
      {s.tv && <div className="mt-3"><ModoTv url={url} /></div>}
    </section>
  )
}

function Configurar({ s, cambiar, empezar, jugadores, urlTv, invitados }) {
  const fijar = k => v => cambiar(x => { x[k] = v })
  return (
    <div className="space-y-5">
      <PreguntaTv s={s} cambiar={cambiar} url={urlTv}
        textoTv="Abrí «Modo TV» en el navegador de la tele: bola grande y tablero. Si la tele canta, apagá la voz de tu teléfono para que no suene doble."
        textoSinTv="Tu teléfono canta los números en voz alta y cada invitado puede ver en el suyo los números que ya salieron." />
      <section className={ui.tarjeta}>
        <p className="mb-3 text-[13px] font-bold text-slate-500">Modalidad (figura para ganar)</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MODOS.map(m => (
            <button key={m.id} onClick={() => fijar('modo')(m.id)}
              className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${s.modo === m.id ? 'border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)]' : 'border-slate-200 bg-white'}`}>
              <MiniFigura id={m.id} />
              <span className="text-[14px] font-bold leading-tight">{m.nombre}</span>
            </button>
          ))}
        </div>
        {modo(s.modo).figuras.length > 1 && <p className="mt-2 text-[12px] text-slate-500">Vale cualquier {s.modo === 'diagonal' ? 'de las dos diagonales' : 'línea completa'}; la miniatura es un ejemplo.</p>}
      </section>

      <section className={`${ui.tarjeta} space-y-5`}>
        <label className="block">
          <span className="mb-2 block text-[13px] font-bold text-slate-500">Premio (opcional)</span>
          <input className={ui.campo} value={s.premio} maxLength={80} placeholder="Ej.: una botella de vino, $10, no lava platos…" onChange={e => fijar('premio')(e.target.value)} />
        </label>
        <Opciones titulo="Cantar los números" valor={s.auto} opciones={[[false, 'Yo los canto (manual)'], [true, 'Automático']]} cambiar={fijar('auto')} />
        {s.auto && <Opciones titulo="Velocidad" valor={s.velocidad} opciones={[[3, '3 s'], [5, '5 s'], [7, '7 s'], [10, '10 s']]} cambiar={fijar('velocidad')} />}
        <Opciones titulo="Personalidad del cantor (comenta cada 3 a 5 bolitas)" valor={s.cantor || 'educadito'} opciones={PERSONALIDADES.map(p => [p.id, `${p.emoji} ${p.nombre}`])} cambiar={fijar('cantor')} />
        <p className="-mt-3 text-[12px] text-slate-500">{PERSONALIDADES.find(p => p.id === (s.cantor || 'educadito'))?.texto} Usa los nombres de los jugadores: a quién le falta poco, quién va de último, quién se olvida de marcar…</p>
        <Opciones titulo="Voz del cantor" valor={s.voz} opciones={[['mujer', 'Femenina'], ['hombre', 'Masculina'], ['no', 'Sin voz']]} cambiar={fijar('voz')} />
        {s.voz !== 'no' && <ElegirVoz tipo={s.voz} />}
        <Opciones titulo="Regla «el que se duerme pierde»: tiempo para cantar ¡BINGO!" valor={s.ventanaSeg} opciones={[[3, '3 s'], [5, '5 s'], [10, '10 s']]} cambiar={fijar('ventanaSeg')} />
        <Opciones titulo="Castigo por bingo falso (dos rondas sin marcar)" valor={s.castigo} opciones={[[true, 'Activado'], [false, 'Sin castigo']]} cambiar={fijar('castigo')} />
      </section>

      <details className={ui.tarjeta}>
        <summary className="cursor-pointer font-bold">Frases con humor (opcional)</summary>
        <p className="mt-2 text-[13px] text-slate-500">Una por línea. Usá <b>{'{n}'}</b> para el nombre. Si lo dejás vacío, usamos las nuestras.</p>
        <p className="mt-4 text-[13px] font-bold text-slate-500">Cuando alguien se duerme</p>
        <textarea rows={3} className={`${ui.campo} mt-1 h-auto py-3`} value={s.frasesDormido} placeholder={FRASES_DORMIDO.slice(0, 2).join('\n')} onChange={e => fijar('frasesDormido')(e.target.value)} />
        <p className="mt-3 text-[13px] font-bold text-slate-500">Cuando alguien canta bingo falso</p>
        <textarea rows={3} className={`${ui.campo} mt-1 h-auto py-3`} value={s.frasesFalso} placeholder={FRASES_FALSO.slice(0, 2).join('\n')} onChange={e => fijar('frasesFalso')(e.target.value)} />
      </details>

      <section className={`${ui.tarjeta} space-y-4`}>
        <TambienJuego s={s} cambiar={cambiar} invitados={invitados} />
        <ModoPrueba s={s} cambiar={cambiar} />
      </section>
      <Jugadores jugadores={jugadores} s={s} />
      <button onClick={empezar} className={`${ui.btn} h-14 w-full text-base`}><Play size={19} />Empezar el bingo</button>
      <p className="text-center text-[12px] text-slate-500">Cada partida reparte cartones nuevos. Los que entren tarde también reciben su cartón.</p>
    </div>
  )
}

// «¿Vos también jugás?»: el organizador juega desde el panel con su propio cartón o marca.
// Se recuerda en este teléfono: en los próximos juegos y eventos ya arranca jugando como esa persona.
const CLAVE_YO = 'sno-yo-juego'
const leerYo = () => { try { return localStorage.getItem(CLAVE_YO) } catch { return null } }
const guardarYo = v => { try { localStorage.setItem(CLAVE_YO, v || 'no') } catch { /* sin memoria */ } }
export function TambienJuego({ s, cambiar, invitados, nota }) {
  // Si ya elegiste antes quién sos y estás en este evento, queda puesto solo
  useEffect(() => {
    const recordado = leerYo()
    if (!s.yo && recordado && recordado !== 'no' && invitados.some(i => i.persona_id === recordado)) cambiar(x => { x.yo = recordado })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invitados])
  const yo = invitados.find(i => i.persona_id === s.yo)
  return (
    <label className="block">
      <span className="mb-2 block text-[13px] font-bold text-slate-500">¿Vos también jugás?</span>
      {yo && <span className="mb-2 flex items-center gap-2 rounded-2xl bg-[color:var(--sno-acento-fondo)] px-3 py-2 text-[14px] font-semibold text-[color:var(--sno-acento-2)]">🎮 Jugás como {yo.nombre.split(' ')[0]}. Al empezar, tu pantalla queda igual que la de los invitados; los controles quedan en «⚙️ Controles».</span>}
      <select className={ui.campo} value={s.yo || ''} onChange={e => { const v = e.target.value; guardarYo(v); cambiar(x => { x.yo = v }) }}>
        <option value="">No, solo dirijo el juego</option>
        {invitados.map(i => <option key={i.persona_id} value={i.persona_id}>Sí, juego como {i.nombre}</option>)}
      </select>
      <span className="mt-1.5 block text-[12px] text-slate-500">{nota || 'Elegí tu nombre, ajustá y tocá empezar: listo, ya estás jugando.'} No hace falta abrir tu enlace de invitado (y no cierres esta página: aquí corre el juego). Lo recordamos para los próximos juegos.</span>
    </label>
  )
}

// Cuando el organizador también juega: al empezar la partida su teléfono queda IGUAL que el de los invitados
// (pantalla limpia) y los controles del anfitrión quedan guardados detrás de «⚙️». Este panel tiene que
// seguir abierto: aquí corre el juego.
export function ModoJugador({ activo, nombre, controles, children, terminado = false, extra = null }) {
  const [panel, setPanel] = useState(false)
  const [hoja, setHoja] = useState(false)
  if (!activo) return <>{controles}{children}</>
  if (panel) {
    return (
      <>
        <button onClick={() => setPanel(false)} className={`${ui.btn} w-full`}>🎮 Volver a mi pantalla de jugador</button>
        {controles}
        {children}
      </>
    )
  }
  return (
    <div className="fixed inset-0 z-30 overflow-y-auto bg-[color:var(--sno-fondo)]">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[color:var(--sno-borde)] bg-[color:var(--sno-fondo)] px-4 py-3">
        <Marca chica />
        <button onClick={() => setHoja(true)} className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-200 px-3.5 text-[13px] font-semibold text-slate-500" aria-label="Controles del anfitrión">
          <Settings2 size={16} />Controles
        </button>
      </header>
      <main className="mx-auto max-w-xl px-4 pb-16 pt-4">
        {nombre && <p className="mb-3 text-center text-[12px] font-semibold text-slate-500">Jugás como {nombre}</p>}
        {children}
        {extra && <div className="mt-4">{extra}</div>}
        {terminado && (
          <button onClick={() => setPanel(true)} className={`${ui.btn} mt-6 w-full`}><RotateCcw size={17} />Ir al panel para otra partida</button>
        )}
      </main>
      {hoja && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/60" onClick={() => setHoja(false)}>
          <div className="w-full space-y-4 rounded-t-3xl bg-[color:var(--sno-tarjeta)] p-5 pb-8" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="text-[17px] font-bold">⚙️ Controles del anfitrión</p>
              <button onClick={() => setHoja(false)} aria-label="Cerrar" className="grid h-9 w-9 place-items-center rounded-full border border-slate-200"><X size={16} /></button>
            </div>
            <div onClick={() => setTimeout(() => setHoja(false), 150)}>{controles}</div>
            <button onClick={() => { setHoja(false); setPanel(true) }} className="text-[13px] font-semibold text-slate-500 underline">Ver el panel completo</button>
            <p className="text-[12px] text-slate-500">No cierres esta página: el juego corre en tu teléfono.</p>
          </div>
        </div>
      )}
    </div>
  )
}

// Modo prueba: jugadores de mentira para probar el juego solo
export function ModoPrueba({ s, cambiar, alSumar }) {
  const hay = Object.keys(s.jugadores || {}).some(esBot)
  function alternar() {
    cambiar(x => {
      if (hay) { for (const id of Object.keys(x.jugadores)) if (esBot(id)) delete x.jugadores[id] }
      else NOMBRES_BOT.forEach((n, i) => { x.jugadores[idBot(i)] = { nombre: n } })
    })
    if (!hay) alSumar?.()
  }
  return (
    <div>
      <p className="mb-2 text-[13px] font-bold text-slate-500">Modo prueba</p>
      <button onClick={alternar} className={`${ui.btnSuave} h-11 w-full`}><Bot size={17} />{hay ? 'Quitar los jugadores de prueba' : 'Sumar 3 jugadores de prueba (bots)'}</button>
      <p className="mt-1.5 text-[12px] text-slate-500">Para probar solo. Los bots juegan desde este teléfono; quitalos antes de jugar en serio.</p>
    </div>
  )
}

function Jugadores({ jugadores, s }) {
  if (!jugadores.length) return <p className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-[14px] text-slate-500">Todavía nadie entró. Pediles que abran su enlace y toquen «🎮 Juegos».</p>
  const total = s.cantados?.length || 0
  return (
    <div className="flex flex-wrap gap-2">
      {jugadores.map(([id, j]) => {
        const dormido = s.dormidos?.[id]
        const castigo = (s.castigados?.[id] || 0) > total
        const gano = s.ganador?.id === id
        return (
          <span key={id} className={`rounded-full border px-3 py-1.5 text-[14px] font-semibold ${gano ? 'border-[color:var(--sno-acento)] text-[color:var(--sno-acento-2)]' : 'border-slate-200'}`}>
            {gano ? '🏆 ' : dormido ? '😴 ' : castigo ? '🚫 ' : esBot(id) ? '🤖 ' : ''}{j.nombre}
          </span>
        )
      })}
    </div>
  )
}

function Partida({ s, cambiar, cantar, terminar, nueva, jugadores, juego }) {
  const ultimo = s.cantados[s.cantados.length - 1]
  const quedan = 75 - s.cantados.length
  return (
    <div className="space-y-5">
      {!juego && <section className="flex flex-col items-center gap-4 rounded-3xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <Bola n={ultimo} />
        <div className="flex-1 text-center sm:text-left">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-slate-500">{s.fase === 'fin' ? 'Partida terminada' : ultimo ? 'Último número' : 'Listos para empezar'}</p>
          <p className="mt-1 text-[34px] font-black leading-none">{ultimo ? `${letra(ultimo)} ${ultimo}` : '—'}</p>
          <p className="mt-2 flex items-center justify-center gap-2 text-[14px] text-slate-500 sm:justify-start"><MiniFigura id={s.modo} tam={8} />{modo(s.modo).nombre} · {s.cantados.length} cantados · quedan {quedan}</p>
          {s.premio && <p className="mt-1 text-[14px] font-semibold text-[color:var(--sno-acento-2)]">Premio: {s.premio}</p>}
        </div>
      </section>}
      {!juego && s.fase === 'jugando' && s.comentario && s.comentario.n === ultimo && <Comentario texto={s.comentario.texto} />}
      {juego && <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-slate-500">Controles del anfitrión · {s.cantados.length} cantados · quedan {quedan}</p>}

      {s.fase === 'jugando' ? (
        <div className="grid grid-cols-2 gap-3">
          <button onClick={cantar} disabled={!quedan} className={`${ui.btn} col-span-2 h-16 text-lg`}>Cantar siguiente número</button>
          <button onClick={() => cambiar(x => { x.auto = !x.auto })} className={`${ui.btnSuave} h-12`}>{s.auto ? <><Pause size={17} />Pausar automático</> : <><Play size={17} />Automático</>}</button>
          <button onClick={() => cambiar(x => { x.vozAqui = !x.vozAqui })} className={`${ui.btnSuave} h-12`}>{s.vozAqui ? <><Volume2 size={17} />Voz aquí: sí</> : <><VolumeX size={17} />Voz aquí: no</>}</button>
          {s.auto && <div className="col-span-2 flex flex-wrap items-center gap-2">
            <span className="text-[13px] font-bold text-slate-500">Cada</span>
            {[3, 5, 7, 10].map(v => <button key={v} onClick={() => cambiar(x => { x.velocidad = v })} className={`h-9 rounded-full border px-3.5 text-[13px] font-semibold ${s.velocidad === v ? 'border-[color:var(--sno-acento)] text-[color:var(--sno-acento-2)]' : 'border-slate-200 text-slate-500'}`}>{v} s</button>)}
          </div>}
        </div>
      ) : (
        <div className="rounded-3xl border border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)] p-5 text-center">
          <p className="text-[30px] font-black">🏆 {s.ganador?.nombre} ganó</p>
          {s.premio && <p className="mt-1 font-semibold">Premio: {s.premio}</p>}
          <button onClick={nueva} className={`${ui.btn} mt-4`}><RotateCcw size={17} />Nueva partida</button>
        </div>
      )}

      <section className="rounded-3xl border border-slate-200 bg-white p-4">
        <Tablero cantados={s.cantados} />
      </section>
      <Jugadores jugadores={jugadores} s={s} />
      {s.fase === 'jugando' && <button onClick={terminar} className={ui.btnMini}><Square size={13} />Terminar sin ganador</button>}
    </div>
  )
}
