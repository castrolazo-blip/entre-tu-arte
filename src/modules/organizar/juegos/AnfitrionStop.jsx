import { Play, Square, RotateCcw, Users, Volume2, VolumeX, SkipForward } from 'lucide-react'
import { ui } from '../marca.jsx'
import { CATEGORIAS_STOP, CATEGORIAS_BASE, LETRAS_FACILES, LETRAS_TODAS, nombreCategoria, sugerir, palabraDeBot } from './stop.js'
import { barajar, semillaMarca } from './marcas.js'
import { hablar } from './canal.js'
import { esBot, azar, entre } from './bots.js'
import { useAnfitrion, primerNombre } from './useAnfitrion.js'
import { Cartel } from './piezas.jsx'
import PartidaStop from './JuegoStop.jsx'
import { ModoTv, Opciones, EnVivo, PreguntaTv, TambienJuego, ModoPrueba, ModoJugador } from './Anfitrion.jsx'
import { useRegistrarPartida } from './registro.js'

const STOP_MS = 5000      // tiempo para terminar después de «¡Bachillerato Stop!»
const RECOGER_MS = 2500   // espera para recibir las últimas respuestas
const DUDA_MS = 20000     // tiempo para votar si una palabra vale
const INICIAL = { juego: 'stop', fase: 'config', cats: CATEGORIAS_BASE, seg: 60, rondas: 5, dificiles: false, tv: false, vozAqui: true, yo: '', jugadores: {} }

const limpiarResp = (r, n) => Array.from({ length: n }, (_, i) => String(r?.[i] || '').trim().slice(0, 40))

function publico(g) {
  const enRevision = g.fase === 'revision'
  return {
    juego: 'stop', partida: g.partida, fase: g.fase, tv: !!g.tv, seg: g.seg,
    n: (g.n || 0) + 1, total: g.letras?.length || g.rondas, letra: g.letra || '',
    cats: (g.cats || []).map(nombreCategoria),
    jugadores: Object.entries(g.jugadores).map(([id, j]) => ({ id, nombre: j.nombre, bot: esBot(id) })),
    hayBots: Object.keys(g.jugadores).some(esBot),
    turno: g.fase === 'escribir' ? { n: `${g.n}-${g.stop ? 's' : 'r'}`, restanMs: Math.max(0, g.hasta - Date.now()) } : null,
    stop: g.stop ? { id: g.stop, nombre: g.jugadores[g.stop]?.nombre || 'Alguien' } : null,
    ci: g.ci || 0,
    filas: enRevision ? Object.keys(g.jugadores).map(id => ({ id, palabra: g.respuestas?.[id]?.[g.ci] || '', ...(g.cal?.[g.ci]?.[id] || { pts: 0 }) })) : [],
    puntos: g.puntos || {}, ganados: g.fase === 'letra' ? g.ganados || {} : {}, banner: g.banner || null,
    // Votación de una palabra dudosa: no se dice quién dudó ni quién votó qué
    duda: enRevision && g.duda ? {
      id: g.duda.id, nombre: g.jugadores[g.duda.id]?.nombre || 'Alguien', palabra: g.respuestas?.[g.duda.id]?.[g.duda.ci] || '',
      clave: g.duda.t, votaron: Object.keys(g.duda.votos).length, total: Object.keys(g.jugadores).length - 1,
      restanMs: Math.max(0, g.duda.hasta - Date.now()),
    } : null,
  }
}

// Anfitrión de «Bachillerato Stop»: letra al azar, todos escriben, el administrador revisa y puntúa.
export default function AnfitrionStop({ ev, invitados }) {
  const { g, s, listo, cambiar, reloj, limpiar, canal } = useAnfitrion(ev, `sno-stop-${ev.id}`, INICIAL, {
    publico,
    hola: ({ id, nombre }) => { g.current.jugadores[id] = { nombre: primerNombre(nombre) } },
    accion: d => {
      if (d.tipo === 'respuestas') recibir(d.de, d.resp, d.final)
      if (d.tipo === 'stop') pedirStop(d.de, d.resp)
      if (d.tipo === 'dudar') dudar(d.de, d.id)
      if (d.tipo === 'votar') votar(d.de, d.si)
    },
    reanudar: () => armar(),
  })
  useRegistrarPartida(ev, s)
  const nombre = id => g.current.jugadores[id]?.nombre || 'Alguien'

  function armar() {
    const x = g.current
    if (x.fase === 'escribir') {
      const n = x.n
      reloj('fase', x.hasta - Date.now(), () => cerrar(n))
      // Un bot que llenó todo a veces canta «¡Stop!» antes de que se acabe el tiempo
      for (const id of Object.keys(x.jugadores).filter(esBot)) {
        if (x.stop || !x.respuestas[id]?.every(Boolean) || azar() < 0.5) continue
        reloj(`stop-${id}`, entre(x.seg * 400, x.seg * 850) - (Date.now() - x.inicio), () => pedirStop(id))
      }
    }
    if (x.fase === 'cerrando') { const n = x.n; reloj('fase', RECOGER_MS, () => aRevision(n)) }
    if (x.fase === 'revision' && x.duda) {
      const t = x.duda.t
      reloj('duda', x.duda.hasta - Date.now(), () => resolverDuda(t))
      for (const id of Object.keys(x.jugadores).filter(esBot)) {
        if (id === x.duda.id || x.duda.votos[id] != null) continue
        reloj(`voto-${id}`, entre(1500, 7000) - (Date.now() - x.duda.t), () => votar(id, azar() < 0.6))
      }
    }
  }

  function nuevaLetra() {
    const x = g.current
    x.letra = x.letras[x.n]
    x.fase = 'escribir'; x.respuestas = {}; x.entregados = {}; x.stop = null; x.cal = {}; x.ci = 0; x.ganados = {}; x.banner = null; x.duda = null
    x.inicio = Date.now(); x.hasta = x.inicio + x.seg * 1000
    for (const id of Object.keys(x.jugadores).filter(esBot)) x.respuestas[id] = x.cats.map(c => palabraDeBot(c, x.letra) || '')
    armar()
    if (x.vozAqui) hablar(`Letra ${x.letra}`, 'mujer')
  }

  function recibir(id, resp, final) {
    const x = g.current
    if (!x.jugadores[id] || esBot(id) || (x.fase !== 'escribir' && x.fase !== 'cerrando')) return
    x.respuestas[id] = limpiarResp(resp, x.cats.length)
    if (final) x.entregados[id] = true
    // Si ya entregaron todos, no hace falta esperar
    if (x.fase === 'cerrando' && Object.keys(x.jugadores).filter(j => !esBot(j)).every(j => x.entregados[j])) { aRevision(x.n); return }
    listo()
  }

  function pedirStop(id, resp) {
    const x = g.current
    if (x.fase !== 'escribir' || x.stop || !x.jugadores[id]) return
    const r = resp ? limpiarResp(resp, x.cats.length) : x.respuestas[id]
    if (!r?.every(Boolean)) return
    x.respuestas[id] = r
    x.stop = id
    x.hasta = Math.min(x.hasta, Date.now() + STOP_MS)
    if (x.vozAqui) hablar(`¡Bachillerato Stop! Lo dijo ${nombre(id)}. Cinco segundos.`, 'mujer')
    armar()
    listo()
  }

  function cerrar(n) {
    const x = g.current
    if (x.fase !== 'escribir' || x.n !== n) return
    limpiar()
    x.fase = 'cerrando'
    armar()
    listo()
  }

  function aRevision(n) {
    const x = g.current
    if (x.fase !== 'cerrando' || x.n !== n) return
    limpiar()
    const ids = Object.keys(x.jugadores)
    x.cal = x.cats.map((_, ci) => sugerir(Object.fromEntries(ids.map(id => [id, x.respuestas[id]?.[ci] || ''])), x.letra))
    x.ci = 0; x.fase = 'revision'; x.banner = null; x.duda = null
    listo()
  }

  // Cualquiera puede dudar de una palabra (sin que se sepa quién); los demás votan si vale
  function dudar(de, id) {
    const x = g.current
    const c = x.cal?.[x.ci]?.[id]
    if (x.fase !== 'revision' || x.duda || !c || c.voto || de === id || !x.respuestas[id]?.[x.ci]) return
    if (de && !x.jugadores[de] && de !== 'admin') return
    x.duda = { ci: x.ci, id, votos: {}, t: Date.now(), hasta: Date.now() + DUDA_MS }
    if (x.vozAqui) hablar(`Hay dudas con la palabra ${x.respuestas[id][x.ci]}. ¡A votar!`, 'mujer')
    armar()
    listo()
  }
  function votar(de, si) {
    const x = g.current
    if (x.fase !== 'revision' || !x.duda || de === x.duda.id || !x.jugadores[de] || x.duda.votos[de] != null) return
    x.duda.votos[de] = !!si
    if (Object.keys(x.jugadores).filter(j => j !== x.duda.id).every(j => x.duda.votos[j] != null)) { resolverDuda(x.duda.t); return }
    listo()
  }
  function resolverDuda(t) {
    const x = g.current
    if (!x.duda || x.duda.t !== t) return
    for (const k of ['duda', ...Object.keys(x.jugadores).map(id => `voto-${id}`)]) reloj(k, 0, () => {})
    const votos = Object.values(x.duda.votos)
    const si = votos.filter(Boolean).length, no = votos.length - si
    const c = x.cal[x.duda.ci][x.duda.id]
    // Gana la mayoría; en empate la palabra se queda
    c.voto = { si, no, ok: no <= si }
    if (no > si) c.pts = 0
    const palabra = x.respuestas[x.duda.id][x.duda.ci]
    if (x.vozAqui) hablar(no > si ? `No vale ${palabra}.` : `${palabra} sí vale.`, 'mujer')
    x.duda = null
    listo()
  }

  function puntuar(id, pts) {
    const x = g.current
    if (x.fase !== 'revision' || !x.cal[x.ci]?.[id]) return
    x.cal[x.ci][id].pts = pts
    listo()
  }

  function siguienteCategoria() {
    const x = g.current
    if (x.fase !== 'revision' || x.duda) return
    if (x.ci + 1 < x.cats.length) { x.ci += 1; listo(); return }
    x.ganados = {}
    for (const id of Object.keys(x.jugadores)) {
      x.ganados[id] = x.cal.reduce((t, c) => t + (c[id]?.pts || 0), 0)
      x.puntos[id] = (x.puntos[id] || 0) + x.ganados[id]
    }
    x.fase = 'letra'
    listo()
  }

  function siguienteLetra() {
    const x = g.current
    if (x.fase !== 'letra') return
    if (x.n + 1 >= x.letras.length) {
      x.fase = 'fin'
      const top = Object.entries(x.puntos).sort((a, b) => b[1] - a[1])
      if (top.length) x.banner = { tipo: 'gano', emoji: '✍️', t: Date.now(), titulo: `¡${nombre(top[0][0])} se lleva el primer lugar!`, frase: `${top[0][1]} puntos.${top[1] ? ` Segundo lugar: ${nombre(top[1][0])}.` : ''}` }
      if (x.vozAqui && x.banner) hablar(x.banner.titulo, 'mujer')
    } else { x.n += 1; nuevaLetra() }
    listo()
  }

  function empezar() {
    const x = g.current
    if (x.yo) x.jugadores[x.yo] = { nombre: primerNombre(invitados.find(i => i.persona_id === x.yo)?.nombre) }
    if (!Object.keys(x.jugadores).length || x.cats.length < 2) return
    limpiar()
    Object.assign(x, { partida: semillaMarca(), letras: barajar(x.dificiles ? LETRAS_TODAS : LETRAS_FACILES).slice(0, x.rondas), n: 0, puntos: {} })
    nuevaLetra()
    listo()
  }

  // Lo que el anfitrión escribe cuando también juega
  const accionYo = (tipo, d) => {
    if (!s.yo) return
    if (tipo === 'respuestas') recibir(s.yo, d.resp, d.final)
    if (tipo === 'stop') pedirStop(s.yo, d.resp)
    if (tipo === 'votar') votar(s.yo, d.si)
  }

  const vista = publico(s)

  const jugadores = Object.entries(s.jugadores)
  const urlTv = `${window.location.origin}${import.meta.env.BASE_URL}organizar/tv?e=${ev.id}&t=${encodeURIComponent(ev.titulo || "")}`
  const total = jugadores.length + (s.yo && !s.jugadores[s.yo] ? 1 : 0)
  const alternarCat = id => cambiar(x => { x.cats = x.cats.includes(id) ? x.cats.filter(c => c !== id) : CATEGORIAS_STOP.map(c => c.id).filter(c => c === id || x.cats.includes(c)) })

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[30px] font-bold leading-tight tracking-[-0.03em]">Bachillerato Stop</h2>
        <p className="mt-1 text-[15px] text-slate-500">Sale una letra y todos escriben una palabra por categoría. Única 10 puntos, repetida 5. Vos revisás y corregís.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <EnVivo conectado={canal.conectado} />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 font-semibold"><Users size={14} />{jugadores.length} {jugadores.length === 1 ? 'jugador' : 'jugadores'}</span>
        {s.tv && s.fase !== 'config' && <ModoTv url={urlTv} />}
      </div>

      {s.fase === 'config' ? (
        <div className="space-y-5">
          <PreguntaTv s={s} cambiar={cambiar} url={urlTv}
            textoTv="Abrí «Modo TV» en la tele: muestra la letra, el reloj y la revisión de cada categoría."
            textoSinTv="Todo se ve en los teléfonos y el tuyo anuncia la letra en voz alta." />
          <section className={`${ui.tarjeta} space-y-5`}>
            <div>
              <p className="mb-2 text-[13px] font-bold text-slate-500">Categorías ({s.cats.length})</p>
              <div className="flex flex-wrap gap-2">
                {CATEGORIAS_STOP.map(c => {
                  const on = s.cats.includes(c.id)
                  return <button key={c.id} onClick={() => alternarCat(c.id)} className={`h-10 rounded-2xl border px-3.5 text-[14px] font-semibold transition ${on ? 'border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)] text-[color:var(--sno-acento-2)]' : 'border-slate-200 bg-white text-slate-500'}`}>{on ? '✓ ' : ''}{c.nombre}</button>
                })}
              </div>
            </div>
            <Opciones titulo="Tiempo por letra" valor={s.seg} opciones={[[30, '30 s'], [45, '45 s'], [60, '60 s'], [90, '90 s'], [120, '2 min']]} cambiar={v => cambiar(x => { x.seg = v })} />
            <Opciones titulo="Cuántas letras" valor={s.rondas} opciones={[[3, '3'], [5, '5'], [8, '8'], [10, '10']]} cambiar={v => cambiar(x => { x.rondas = v })} />
            <Opciones titulo="Letras" valor={s.dificiles} opciones={[[false, 'Sin las difíciles'], [true, 'Todas (K, Ñ, Q, W, X, Y, Z)']]} cambiar={v => cambiar(x => { x.dificiles = v })} />
            <TambienJuego s={s} cambiar={cambiar} invitados={invitados} nota="Si jugás, escribís aquí mismo y después revisás." />
            <ModoPrueba s={s} cambiar={cambiar} />
          </section>
          <div className="flex flex-wrap gap-2">
            {jugadores.length ? jugadores.map(([id, j]) => <span key={id} className="rounded-full border border-slate-200 px-3 py-1.5 text-[14px] font-semibold">{esBot(id) ? '🤖 ' : ''}{j.nombre}</span>)
              : <p className="w-full rounded-2xl border border-dashed border-slate-200 p-4 text-center text-[14px] text-slate-500">Todavía nadie entró. Pediles que abran su enlace y toquen «🎮 Juegos».</p>}
          </div>
          <button onClick={empezar} disabled={total < 1 || s.cats.length < 2} className={`${ui.btn} h-14 w-full text-base`}><Play size={19} />Sacar la primera letra</button>
        </div>
      ) : (
        <ModoJugador terminado={s.fase === 'fin'} activo={!!s.yo} nombre={invitados.find(i => i.persona_id === s.yo)?.nombre?.split(' ')[0]} controles={<>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => cambiar(x => { x.vozAqui = !x.vozAqui })} className={ui.btnMini}>{s.vozAqui ? <><Volume2 size={14} />Voz aquí: sí</> : <><VolumeX size={14} />Voz aquí: no</>}</button>
            {s.fase === 'escribir' && <button onClick={() => cerrar(s.n)} className={ui.btnMini}><SkipForward size={14} />Cortar el tiempo</button>}
            {s.fase !== 'fin' && <button onClick={() => window.confirm('¿Terminar el juego?') && cambiar(x => { limpiar(); x.fase = 'config'; x.banner = null })} className={ui.btnMini}><Square size={13} />Terminar</button>}
          </div>
          {s.fase === 'fin' && <button onClick={() => cambiar(x => { x.fase = 'config'; x.banner = null })} className={`${ui.btn} w-full`}><RotateCcw size={17} />Jugar otra vez</button>}
        </>}>
          <PartidaStop s={vista} yoId={s.yo || null} accion={accionYo}
            anfitrion={{ puntuar, dudar: id => dudar(s.yo || 'admin', id), siguienteCategoria, siguienteLetra, ultima: vista.ci + 1 >= vista.cats.length, ultimaLetra: s.n + 1 >= (s.letras?.length || 0) }} />
        </ModoJugador>
      )}
      <Cartel banner={s.banner} />
    </div>
  )
}
