import { useEffect, useReducer, useRef } from 'react'
import { Play, Pause, SkipForward, Square, RotateCcw, Users, Volume2, VolumeX } from 'lucide-react'
import { ui } from '../marca.jsx'
import { CATEGORIAS, TODAS, PREGUNTAS_PISTA, alAzar, barajar, repartir, ocultar, semillaMarca, TIPOS, marcasRecientes, anotarPartida } from './marcas.js'
import { useCanalJuego, hablar, usePantallaEncendida } from './canal.js'
import { Cartel } from './piezas.jsx'
import PartidaMarca from './JuegoMarca.jsx'
import { ModoTv, Opciones, EnVivo, PreguntaTv, TambienJuego, ModoPrueba, ModoJugador } from './Anfitrion.jsx'
import { esBot, azar, entre, acierta, pistaDeBot } from './bots.js'
import { useRegistrarPartida } from './registro.js'

const INICIAL = { juego: 'marca', fase: 'config', categoria: 'todas', turnoSeg: 30, pistaDesde: 5, pistaTipo: true, ganadores: 1, yo: '', jugadores: {}, tv: false, vozAqui: true }
const clave = id => `sno-marca-${id}`
function leer(id) {
  try { const g = JSON.parse(localStorage.getItem(clave(id))); if (g?.fase) return g } catch { /* sin memoria */ }
  return { ...INICIAL }
}
const ESPERA_MS = 2000
const TARDE_MS = 20000
const primerNombre = s => (s || '').trim().split(/\s+/)[0] || 'Alguien'

function publico(g) {
  const turno = g.turno && { id: g.turno.id, n: g.turno.n, restanMs: g.siguiente ? 0 : g.pausa != null ? g.pausa : Math.max(0, g.turno.hasta - Date.now()) }
  return {
    juego: 'marca', partida: g.partida, fase: g.fase, categoria: g.categoria, turnoSeg: g.turnoSeg, pistaDesde: g.pistaDesde, pistaTipo: g.pistaTipo !== false, ganadores: g.ganadores ?? 1, tv: !!g.tv,
    ronda: g.ronda, orden: g.orden || [], adivinaron: g.adivinaron || [], turno, pausa: g.pausa != null || !!g.siguiente, pista: g.pista || null,
    enPausa: g.pausa != null, pausaDe: g.pausaDe || null, siguiente: g.siguiente ? { id: g.siguiente.id, antes: g.turno?.id } : null,
    tarde: g.ultimo && Date.now() < g.ultimo.hasta ? g.ultimo.id : null,
    guia: g.guia || {},
    pistas: g.pistas || {}, banner: g.banner || null, aviso: g.aviso || null,
    marcas: Object.fromEntries(Object.entries(g.marcas || {}).map(([id, m]) => [id, ocultar(m)])),
    jugadores: Object.entries(g.jugadores || {}).map(([id, j]) => ({ id, nombre: j.nombre, bot: esBot(id) })),
    hayBots: Object.keys(g.jugadores || {}).some(esBot),
  }
}

// Anfitrión de «Adivina la marca». Si el organizador también juega, ve su propia partida sin su marca.
export default function AnfitrionMarca({ ev, invitados }) {
  const g = useRef(null)
  if (!g.current) g.current = leer(ev.id)
  const [, render] = useReducer(x => x + 1, 0)
  const reloj = useRef(null)
  const relojBot = useRef(null)
  const relojCambio = useRef(null)
  const relojTarde = useRef(null)

  const canal = useCanalJuego(ev.id, {
    conectado: () => emitir(),
    pedir: () => emitir(),
    hola: ({ id, nombre }) => { if (id) { sumar(id, nombre); emitir() } },
    accion: ({ tipo, de, id, texto }) => accion(tipo, { de, id, texto }),
  })
  function guardar() { try { localStorage.setItem(clave(ev.id), JSON.stringify(g.current)) } catch { /* sin memoria */ } }
  function emitir() { canal.enviar('estado', publico(g.current)) }
  function listo() { guardar(); render(); emitir() }
  function cambiar(fn) { fn(g.current); listo() }
  const nombre = id => g.current.jugadores[id]?.nombre || 'Alguien'

  // Alguien entra a la sala (o llega tarde a una partida ya empezada)
  function sumar(id, nombreCompleto) {
    const s = g.current
    const nuevo = !s.jugadores[id]
    s.jugadores[id] = { nombre: primerNombre(nombreCompleto) }
    if (s.fase === 'jugando' && !s.orden.includes(id)) {
      s.orden.push(id)
      const nueva = repartir([id], s.categoria, Object.values(s.marcas), marcasRecientes())
      Object.assign(s.marcas, nueva)
      anotarPartida(Object.values(nueva), false)
    }
    guardar()
    if (nuevo) render()
  }

  function armar() {
    clearTimeout(reloj.current)
    const s = g.current
    if (s.fase !== 'jugando' || s.pausa != null || s.siguiente) return
    const n = s.turno.n
    reloj.current = setTimeout(() => finTurno(n, 'tiempo'), Math.max(0, s.turno.hasta - Date.now()))
  }
  function nuevoTurno(id) {
    const s = g.current
    s.turno = { id, n: (s.turno?.n || 0) + 1, hasta: Date.now() + s.turnoSeg * 1000 }
    s.pausa = null
    armar()
    clearTimeout(relojBot.current)
    if (esBot(id)) relojBot.current = setTimeout(() => jugarBot(s.turno.n), entre(4000, 9000))
  }
  // Turno de un bot: pide pista si puede, y adivina con más chance cuantas más rondas pasan
  function jugarBot(n) {
    const s = g.current
    if (s.fase !== 'jugando' || s.turno.n !== n) return
    if (s.pausa != null) { relojBot.current = setTimeout(() => jugarBot(n), 3000); return }
    const id = s.turno.id
    if (s.ronda > s.pistaDesde && s.pistas[id] !== s.ronda && azar() < 0.7) {
      accion('pista', { de: id })
      relojBot.current = setTimeout(() => jugarBot(n), entre(6000, 10000))
      return
    }
    if (azar() < Math.min(0.15 + 0.12 * (s.ronda - 1), 0.85)) accion('adivino', { id })
    else if (azar() < 0.6) accion('pasar', { de: id })
  }
  function finTurno(n, motivo) {
    const s = g.current
    if (s.fase !== 'jugando' || s.turno.n !== n) return
    // Si adivinó justo cuando se acabó el turno, todavía se le puede marcar un rato
    s.ultimo = { id: s.turno.id, hasta: Date.now() + TARDE_MS }
    clearTimeout(relojTarde.current)
    relojTarde.current = setTimeout(() => { if (g.current.ultimo?.hasta <= Date.now()) { g.current.ultimo = null; listo() } }, TARDE_MS + 50)
    s.aviso = { t: Date.now(), texto: motivo === 'tiempo' ? `⏰ Se acabó el tiempo de ${nombre(s.turno.id)}` : motivo === 'salto' ? `Se saltó el turno de ${nombre(s.turno.id)}` : `${nombre(s.turno.id)} pasó el turno` }
    avanzar()
    listo()
  }
  const adivino = id => g.current.adivinaron.some(a => a.id === id)
  function avanzar() {
    const s = g.current
    const faltan = s.orden.filter(id => !adivino(id))
    if (faltan.length <= 1) return terminar(faltan[0])
    const i = s.orden.indexOf(s.turno.id)
    for (let j = 1; j <= s.orden.length; j++) {
      const k = (i + j) % s.orden.length
      if (adivino(s.orden[k])) continue
      // Respiro de 2 s entre turnos: todos ven quién sigue y después arranca su reloj
      clearTimeout(reloj.current); clearTimeout(relojBot.current)
      s.siguiente = { id: s.orden[k], sube: k <= i, hasta: Date.now() + ESPERA_MS }
      s.pista = null
      esperarSiguiente()
      return
    }
  }
  function esperarSiguiente() {
    clearTimeout(relojCambio.current)
    const sig = g.current.siguiente
    if (sig) relojCambio.current = setTimeout(arrancarSiguiente, Math.max(0, sig.hasta - Date.now()))
  }
  function arrancarSiguiente() {
    const s = g.current
    const sig = s.siguiente
    if (s.fase !== 'jugando' || !sig) return
    s.siguiente = null
    if (sig.sube) s.ronda += 1
    nuevoTurno(sig.id)
    listo()
  }
  function terminar(ultimo) {
    const s = g.current
    clearTimeout(reloj.current); clearTimeout(relojBot.current); clearTimeout(relojCambio.current)
    s.fase = 'fin'; s.pausa = null; s.siguiente = null
    // Nunca se anuncia quién perdió: solo quién adivinó y quién ganó
    const ul = s.adivinaron[s.adivinaron.length - 1]
    if (ultimo && ul) s.banner = { tipo: 'gano', emoji: '🏆', t: Date.now(), titulo: `¡${nombre(ul.id)} adivinó!`, frase: `Era ${s.marcas[ul.id]}. Se terminó el juego: ganó ${nombre(s.adivinaron[0].id)}.` }
  }

  function marcarAdivino(id) {
    const s = g.current
    s.adivinaron.push({ id, ronda: s.ronda })
    const puesto = s.adivinaron.length
    s.banner = { tipo: 'adivino', emoji: '🎯', t: Date.now(), titulo: `¡${nombre(id)} adivinó!`, frase: `Era ${s.marcas[id]}. ${puesto === 1 ? '¡Primer lugar!' : `Puesto ${puesto}`} · ronda ${s.ronda}.` }
    if (s.ultimo?.id === id) s.ultimo = null
    // Con muchos jugadores no se espera al último: el juego termina cuando ya hay ganador (o podio)
    const meta = s.ganadores ?? 1
    if (meta && puesto >= Math.min(meta, s.orden.length - 1)) {
      const ganador = s.adivinaron[0].id
      s.banner = { tipo: 'gano', emoji: '🏆', t: Date.now(), titulo: `¡${nombre(ganador)} ganó!`,
        frase: meta === 1 ? `Era ${s.marcas[ganador]}. Adivinó en la ronda ${s.adivinaron[0].ronda}.` : `Podio: ${s.adivinaron.slice(0, 3).map(a => nombre(a.id)).join(', ')}.` }
      terminar(null)
      return
    }
    if (id === s.turno.id && !s.siguiente) {
      clearTimeout(relojBot.current)
      avanzar()
      return
    }
    // Adivinó al filo (en el respiro o al empezar el turno de otro): solo revisamos si ya terminó la partida
    const faltan = s.orden.filter(x => !adivino(x))
    if (faltan.length <= 1) terminar(faltan[0])
  }

  function accion(tipo, { de, id, texto } = {}) {
    const s = g.current
    if (s.fase !== 'jugando') return
    if (tipo === 'pausa') {
      // Cualquiera puede pausar (alguien se paró) y cualquiera puede seguir
      if (s.siguiente) return
      const quien = de ? nombre(de) : 'El anfitrión'
      alternarPausa()
      s.pausaDe = s.pausa != null ? quien : null
      s.aviso = { t: Date.now(), texto: s.pausa != null ? `⏸️ ${quien} pausó el juego` : `▶️ ${quien} siguió el juego` }
      listo()
      return
    }
    if (tipo === 'guia') {
      // El jugador va marcando lo que le contestan: sin marcar → ❌ no es → ✅ sí es → sin marcar
      if (!de || !s.orden.includes(de) || !TIPOS.some(t => t.id === id)) return
      s.guia = s.guia || {}
      const mia = { ...(s.guia[de] || {}) }
      const ahora = mia[id] === 'no' ? 'si' : mia[id] === 'si' ? null : 'no'
      if (ahora) mia[id] = ahora; else delete mia[id]
      s.guia[de] = mia
      listo()
      return
    }
    if (tipo === 'adivino') {
      const vale = id === s.turno.id || (s.ultimo?.id === id && Date.now() < s.ultimo.hasta)
      if (!vale || adivino(id)) return
      marcarAdivino(id)
      listo()
      return
    }
    if (s.siguiente) return
    if (tipo === 'respuesta') {
      // Respuesta escrita (cuando se juega con bots, que no pueden contestar de viva voz)
      if (!de || de !== s.turno.id || !texto?.trim()) return
      if (acierta(texto, s.marcas[de])) marcarAdivino(de)
      else s.aviso = { t: Date.now(), texto: `❌ ${nombre(de)} dijo «${texto.trim().slice(0, 40)}»: no es.` }
    } else if (tipo === 'pista') {
      if (de !== s.turno.id || s.ronda <= s.pistaDesde || s.pistas[de] === s.ronda) return
      const otros = s.orden.filter(x => x !== de)
      s.pistas[de] = s.ronda
      const quien = alAzar(otros)
      s.pista = { para: de, de: quien, pregunta: alAzar(PREGUNTAS_PISTA), t: Date.now() }
      if (esBot(quien)) s.pista.respuesta = pistaDeBot(s.marcas[de])
      // La pista le da tiempo extra para escuchar la respuesta
      if (s.pausa == null) { s.turno.hasta = Math.max(s.turno.hasta, Date.now() + 20000); armar() }
    } else if (tipo === 'pasar') {
      if (de && de !== s.turno.id) return
      finTurno(s.turno.n, de ? 'paso' : 'salto')
      return
    }
    listo()
  }

  function empezar() {
    const s = g.current
    if (s.yo) sumar(s.yo, invitados.find(i => i.persona_id === s.yo)?.nombre)
    const ids = Object.keys(s.jugadores)
    if (ids.length < 2) return
    const orden = barajar(ids)
    const marcas = repartir(orden, s.categoria, [], marcasRecientes())   // nada de las últimas 10 partidas
    anotarPartida(Object.values(marcas))
    Object.assign(s, {
      fase: 'jugando', partida: semillaMarca(), orden, marcas, adivinaron: [], ronda: 1,
      pistas: {}, pista: null, banner: null, aviso: null, turno: null, siguiente: null, pausa: null, pausaDe: null, ultimo: null, guia: {},
    })
    nuevoTurno(orden[0])
    listo()
  }
  function alternarPausa() {
    const s = g.current
    if (s.pausa != null) { s.turno.hasta = Date.now() + s.pausa; s.pausa = null; armar() }
    else { s.pausa = Math.max(0, s.turno.hasta - Date.now()); clearTimeout(reloj.current) }
  }
  const pausar = () => accion('pausa', {})

  useEffect(() => {
    armar()
    esperarSiguiente()
    const s = g.current
    if (s.fase === 'jugando' && !s.siguiente && esBot(s.turno?.id)) relojBot.current = setTimeout(() => jugarBot(s.turno.n), 3000)
    return () => { clearTimeout(reloj.current); clearTimeout(relojBot.current); clearTimeout(relojCambio.current); clearTimeout(relojTarde.current) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const s = g.current
  useRegistrarPartida(ev, s)
  // Si se apaga la pantalla del anfitrión, el juego se congela: la mantenemos encendida
  usePantallaEncendida(s.fase === 'jugando')
  const dicho = useRef({ turno: s.turno?.n, banner: s.banner?.t, pista: s.pista?.t })
  useEffect(() => {
    const d = dicho.current
    if (s.fase !== 'config' && s.vozAqui !== false) {
      if (s.banner && s.banner.t !== d.banner) hablar(`${s.banner.titulo} ${s.banner.frase || ''}`, 'mujer')
      else if (s.pista && s.pista.t !== d.pista) hablar(`Pista para ${nombre(s.pista.para)}. Contesta ${nombre(s.pista.de)}: ${s.pista.pregunta}`, 'mujer')
      else if (s.fase === 'jugando' && s.turno && s.turno.n !== d.turno) hablar(`Turno de ${nombre(s.turno.id)}`, 'mujer')
    }
    dicho.current = { turno: s.turno?.n, banner: s.banner?.t, pista: s.pista?.t }
  })
  const jugadores = Object.entries(s.jugadores)
  const urlTv = `${window.location.origin}${import.meta.env.BASE_URL}organizar/tv?e=${ev.id}&t=${encodeURIComponent(ev.titulo || "")}`
  const vista = s.fase !== 'config' ? publico(s) : null

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[30px] font-bold leading-tight tracking-[-0.03em]">Adivina la marca</h2>
        <p className="mt-1 text-[15px] text-slate-500">Cada quien tiene una marca secreta que ven todos menos su dueño. En su turno pregunta cosas de sí o no; los demás tocan su nombre para ver la marca y contestar.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <EnVivo conectado={canal.conectado} />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 font-semibold"><Users size={14} />{jugadores.length} {jugadores.length === 1 ? 'jugador' : 'jugadores'}</span>
        {s.tv && s.fase !== 'config' && <ModoTv url={urlTv} />}
      </div>

      {s.fase === 'config' ? (
        <div className="space-y-5">
          <PreguntaTv s={s} cambiar={cambiar} url={urlTv}
            textoTv="Abrí «Modo TV» en el navegador de la tele: muestra el turno, el reloj y la pista (nunca la marca de quien juega)."
            textoSinTv="Todo se ve en los teléfonos y el tuyo anuncia en voz alta los turnos, las pistas y quién adivinó." />
          <section className={`${ui.tarjeta} space-y-5`}>
            <Opciones titulo="Categoría de marcas" valor={s.categoria} opciones={[TODAS, ...CATEGORIAS].map(c => [c.id, c.nombre])} cambiar={v => cambiar(x => { x.categoria = v })} />
            <Opciones titulo="Tiempo por turno" valor={s.turnoSeg} opciones={[[20, '20 s'], [30, '30 s'], [45, '45 s'], [60, '60 s']]} cambiar={v => cambiar(x => { x.turnoSeg = v })} />
            <Opciones titulo="Guía para preguntar: lista de tipos (¿soy bebida? ¿transporte?…)" valor={s.pistaTipo !== false} opciones={[[true, 'Sí'], [false, 'No']]} cambiar={v => cambiar(x => { x.pistaTipo = v })} />
            <Opciones titulo="¿Cuándo termina?" valor={s.ganadores ?? 1} opciones={[[1, 'Cuando alguien adivina'], [3, 'Cuando hay podio (3)'], [0, 'Hasta el último']]} cambiar={v => cambiar(x => { x.ganadores = v })} />
            <Opciones titulo="Pista: se puede pedir después de" valor={s.pistaDesde} opciones={[[3, '3 rondas'], [5, '5 rondas'], [7, '7 rondas']]} cambiar={v => cambiar(x => { x.pistaDesde = v })} />
            <TambienJuego s={s} cambiar={cambiar} invitados={invitados} nota="Si jugás, en esta pantalla no vas a ver tu marca." />
            <ModoPrueba s={s} cambiar={cambiar} />
          </section>
          <div className="flex flex-wrap gap-2">
            {jugadores.length ? jugadores.map(([id, j]) => <span key={id} className="rounded-full border border-slate-200 px-3 py-1.5 text-[14px] font-semibold">{esBot(id) ? '🤖 ' : ''}{j.nombre}</span>)
              : <p className="w-full rounded-2xl border border-dashed border-slate-200 p-4 text-center text-[14px] text-slate-500">Todavía nadie entró. Pediles que abran su enlace y toquen «🎮 Juegos».</p>}
          </div>
          <button onClick={empezar} disabled={jugadores.length + (s.yo && !s.jugadores[s.yo] ? 1 : 0) < 2} className={`${ui.btn} h-14 w-full text-base`}><Play size={19} />Repartir marcas y empezar</button>
          <p className="text-center text-[12px] text-slate-500">Se necesitan al menos 2 jugadores. Los que lleguen tarde reciben su marca al entrar.</p>
        </div>
      ) : (
        <ModoJugador terminado={s.fase === 'fin'} activo={!!s.yo} nombre={invitados.find(i => i.persona_id === s.yo)?.nombre?.split(' ')[0]} controles={<>
          {s.fase === 'jugando' && (
            <div className="flex flex-wrap gap-2">
              <button onClick={() => cambiar(x => { x.vozAqui = !x.vozAqui })} className={ui.btnMini}>{s.vozAqui ? <><Volume2 size={14} />Voz aquí: sí</> : <><VolumeX size={14} />Voz aquí: no</>}</button>
              <button onClick={pausar} disabled={!!s.siguiente} className={ui.btnMini}>{s.pausa != null ? <><Play size={14} />Seguir</> : <><Pause size={14} />Pausar</>}</button>
              <button onClick={() => accion('pasar', {})} className={ui.btnMini}><SkipForward size={14} />Pasar turno</button>
              <button onClick={() => window.confirm('¿Terminar el juego ahora?') && cambiar(() => terminar())} className={ui.btnMini}><Square size={13} />Terminar</button>
            </div>
          )}
          {s.fase === 'fin' && <button onClick={() => cambiar(x => { x.fase = 'config'; x.banner = null; x.turno = null })} className={`${ui.btn} w-full`}><RotateCcw size={17} />Nueva partida</button>}
        </>}>
          <PartidaMarca s={vista} yoId={s.yo || null} accion={(tipo, datos = {}) => accion(tipo, { de: tipo === 'pausa' ? s.yo || undefined : s.yo || s.turno?.id, ...datos })} />
        </ModoJugador>
      )}
      <Cartel banner={s.banner} />
    </div>
  )
}
