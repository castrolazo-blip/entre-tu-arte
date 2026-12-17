import { useEffect, useRef } from 'react'
import { Play, Square, RotateCcw, Users, Volume2, VolumeX, Shuffle, Trophy } from 'lucide-react'
import { ui } from '../marca.jsx'
import { CATEGORIAS_PAPA, RETOS_PAPA, MECHAS, PASO_MAX_SEG } from './papa.js'
import { barajar, semillaMarca } from './marcas.js'
import { hablar } from './canal.js'
import { esBot, azar, entre } from './bots.js'
import { useAnfitrion, primerNombre } from './useAnfitrion.js'
import { Cartel } from './piezas.jsx'
import PartidaPapa from './JuegoPapa.jsx'
import { ModoTv, Opciones, EnVivo, PreguntaTv, TambienJuego, ModoPrueba, ModoJugador } from './Anfitrion.jsx'
import { useRegistrarPartida } from './registro.js'

const INICIAL = { juego: 'papa', fase: 'config', modo: 'pelota', elegidos: null, vidasIni: 3, mecha: 'normal', retos: true, tv: false, vozAqui: true, yo: '', jugadores: {} }

const vivos = g => Object.keys(g.vidas || {}).filter(id => g.vidas[id] > 0)
const conPelota = g => g.modo === 'pelota'

// Lo que ven todos. Nunca incluye cuándo explota la papa.
function publico(g) {
  return {
    juego: 'papa', modo: g.modo || 'celular', partida: g.partida, fase: g.fase, vidasIni: g.vidasIni, mecha: g.mecha, retos: !!g.retos, tv: !!g.tv,
    jugadores: Object.entries(g.jugadores).map(([id, j]) => ({ id, nombre: j.nombre, bot: esBot(id) })),
    hayBots: Object.keys(g.jugadores).some(esBot),
    ronda: g.ronda || 0, categoria: g.categoria || '', tiene: g.tiene || null, anterior: g.anterior || null, pases: g.pases || 0,
    // turno = cuánto le queda a quien tiene la papa antes de que salte sola
    desde: g.fase === 'jugando' ? Date.now() - (g.inicioRonda || Date.now()) : 0,
    turno: g.fase === 'jugando' && !conPelota(g) ? { n: g.pases, restanMs: Math.max(0, g.recibio + PASO_MAX_SEG * 1000 - Date.now()) } : null,
    vidas: g.vidas || {}, fuera: g.fuera || [], boom: g.boom || null, ganador: g.ganador || null, banner: g.banner || null,
  }
}

// Anfitrión de «Papa caliente»: la papa pasa de teléfono en teléfono hasta que explota.
export default function AnfitrionPapa({ ev, invitados }) {
  const { g, s, listo, cambiar, reloj, limpiar, canal } = useAnfitrion(ev, `sno-papa-${ev.id}`, INICIAL, {
    publico,
    hola: ({ id, nombre }) => { g.current.jugadores[id] = { nombre: primerNombre(nombre) } },
    accion: d => { if (d.tipo === 'pasar') pasar(d.de, d.a) },
    reanudar: () => armar(),
  })
  useRegistrarPartida(ev, s)
  const nombre = id => g.current.jugadores[id]?.nombre || 'Alguien'

  // Relojes según la fase (también al recargar la página)
  function armar() {
    const x = g.current
    if (x.fase === 'jugando') {
      const r = x.ronda
      reloj('mecha', x.explota - Date.now(), () => explotar(r))
      if (!conPelota(x)) armarTurno()
    }
    // Después del ¡BOOM! se espera al organizador: así da tiempo al reto
  }
  function armarTurno() {
    const x = g.current
    const p = x.pases
    reloj('salto', x.recibio + PASO_MAX_SEG * 1000 - Date.now(), () => saltaSola(p))
    // Un bot la pasa rápido (entre 1,5 y 5 s)
    if (esBot(x.tiene)) reloj('bot', entre(1500, 5000), () => { if (g.current.pases === p) pasar(x.tiene, elegirA(x.tiene)) })
    else reloj('bot', 0, () => {})
  }
  // A quién se la puede pasar: cualquiera vivo menos uno mismo y (si se puede) quien se la acaba de pasar
  function candidatos(de) {
    const x = g.current
    const l = vivos(x).filter(id => id !== de)
    const sinAnterior = l.filter(id => id !== x.anterior)
    return sinAnterior.length ? sinAnterior : l
  }
  function elegirA(de) { const l = candidatos(de); return l[Math.floor(azar() * l.length)] }

  function darPapa(a, de) {
    const x = g.current
    x.anterior = de; x.tiene = a; x.pases += 1; x.recibio = Date.now()
    armarTurno()
  }
  function pasar(de, a) {
    const x = g.current
    if (x.fase !== 'jugando' || x.tiene !== de || !candidatos(de).includes(a)) return
    darPapa(a, de)
    listo()
  }
  function saltaSola(p) {
    const x = g.current
    if (x.fase !== 'jugando' || x.pases !== p) return
    darPapa(elegirA(x.tiene), x.tiene)
    listo()
  }
  function explotar(r) {
    const x = g.current
    if (x.fase !== 'jugando' || x.ronda !== r) return
    limpiar()
    // Con pelota: la app no sabe quién la tenía; lo marca el organizador
    if (conPelota(x)) { x.fase = 'quien'; listo(); return }
    castigar(x.tiene)
  }
  function marcarQuien(id) {
    const x = g.current
    if (x.fase !== 'quien' || !(x.vidas[id] > 0)) return
    castigar(id)
  }
  function castigar(id) {
    const x = g.current
    x.vidas[id] = Math.max(0, (x.vidas[id] || 0) - 1)
    const sale = x.vidas[id] === 0
    if (sale) x.fuera.push(id)
    const reto = x.retos ? RETOS_PAPA[Math.floor(azar() * RETOS_PAPA.length)] : null
    x.boom = { id, t: Date.now(), reto, sale }
    x.fase = 'boom'
    const frase = sale ? `${nombre(id)} se quedó sin vidas y sale del juego.` : `Pierde una vida: le ${x.vidas[id] === 1 ? 'queda 1' : `quedan ${x.vidas[id]}`}.`
    x.banner = { tipo: 'falso', emoji: '💥', t: Date.now(), titulo: `¡BOOM! A ${nombre(id)}`, frase: reto ? `${frase} 🎭 Reto: ${reto}` : frase }
    armar()
    listo()
  }
  function siguienteRonda(r) {
    const x = g.current
    if (x.fase !== 'boom' || x.ronda !== r) return
    limpiar()
    const quedan = vivos(x)
    if (quedan.length <= 1) {
      x.fase = 'fin'
      x.ganador = quedan[0] || x.boom?.id || null
      x.banner = { tipo: 'gano', emoji: '🥔', t: Date.now(), titulo: `¡${nombre(x.ganador)} sobrevivió a la papa!`, frase: x.fuera.length ? `Segundo lugar: ${nombre(x.fuera[x.fuera.length - 1])}.` : '' }
    } else nuevaRonda(quedan[Math.floor(azar() * quedan.length)])
    listo()
  }
  function nuevaRonda(empieza) {
    const x = g.current
    const [min, max] = MECHAS[x.mecha] || MECHAS.normal
    x.ronda += 1
    x.categoria = x.cats[(x.ronda - 1) % x.cats.length]
    x.fase = 'jugando'; x.boom = null; x.banner = null
    x.inicioRonda = Date.now()
    x.explota = Date.now() + entre(min, max) * 1000
    if (conPelota(x)) empieza = null
    x.tiene = empieza; x.anterior = null; x.recibio = Date.now(); x.pases = (x.pases || 0) + 1
    armar()
  }

  function empezar() {
    const x = g.current
    let ids
    if (conPelota(x)) {
      // Con pelota juegan los invitados elegidos (no necesitan el teléfono) y los bots de prueba
      for (const i of elegidos()) x.jugadores[i.persona_id] = { nombre: primerNombre(i.nombre) }
      ids = [...elegidos().map(i => i.persona_id), ...Object.keys(x.jugadores).filter(esBot)]
    } else {
      // Si el organizador jugó antes y ahora no, sale de la lista
      if (x.hostId && x.hostId !== x.yo) delete x.jugadores[x.hostId]
      if (x.yo) x.jugadores[x.yo] = { nombre: primerNombre(invitados.find(i => i.persona_id === x.yo)?.nombre) }
      x.hostId = x.yo || null
      ids = Object.keys(x.jugadores)
    }
    if (ids.length < 2) return
    limpiar()
    Object.assign(x, { partida: semillaMarca(), ronda: 0, pases: 0, vidas: Object.fromEntries(ids.map(id => [id, x.vidasIni])), fuera: [], ganador: null, cats: barajar(CATEGORIAS_PAPA) })
    nuevaRonda(ids[Math.floor(azar() * ids.length)])
    listo()
  }
  function otraCategoria() {
    cambiar(x => { if (x.fase === 'jugando') { x.cats.push(x.categoria); x.categoria = x.cats.splice(x.ronda, 1)[0] || x.categoria } })
  }
  function terminar() {
    if (!window.confirm('¿Terminar la papa caliente?')) return
    cambiar(x => { limpiar(); x.fase = 'config'; x.banner = null; x.boom = null })
  }

  // Voz: anuncia cada ronda y la explosión
  const dicho = useRef(`${s.fase}-${s.ronda}`)
  useEffect(() => {
    const k = `${s.fase}-${s.ronda}`
    if (dicho.current === k) return
    dicho.current = k
    if (s.vozAqui === false) return
    if (s.fase === 'jugando') hablar(`Ronda ${s.ronda}. ${s.categoria}. ${s.tiene ? `¡Empieza ${nombre(s.tiene)}!` : '¡Pasen la pelota!'}`, 'mujer')
    else if (s.fase === 'quien') hablar('¡Bum! ¿Quién tenía la pelota?', 'mujer')
    else if (s.fase === 'boom') hablar(`¡Bum! Le explotó a ${nombre(s.boom.id)}`, 'mujer')
    else if (s.fase === 'fin' && s.banner) hablar(s.banner.titulo, 'mujer')
  })

  const jugadores = Object.entries(s.jugadores)
  const urlTv = `${window.location.origin}${import.meta.env.BASE_URL}organizar/tv?e=${ev.id}&t=${encodeURIComponent(ev.titulo || "")}`
  // Con pelota: por defecto juegan todos los invitados; el organizador puede quitar a alguien
  function elegidos() { const e = g.current.elegidos; return e ? invitados.filter(i => e.includes(i.persona_id)) : invitados }
  const alternarElegido = id => cambiar(x => {
    const l = x.elegidos || invitados.map(i => i.persona_id)
    x.elegidos = l.includes(id) ? l.filter(y => y !== id) : [...l, id]
  })
  const bots = jugadores.filter(([id]) => esBot(id)).length
  const total = conPelota(s) ? elegidos().length + bots : jugadores.length + (s.yo && !s.jugadores[s.yo] ? 1 : 0)

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-[30px] font-bold leading-tight tracking-[-0.03em]">Papa caliente</h2>
        <p className="mt-1 text-[15px] text-slate-500">{conPelota(s) ? 'Se pasan una pelota de verdad' : 'La papa pasa de teléfono en teléfono'}: para pasarla hay que decir algo de la categoría. Tiene una mecha secreta y al que le explota pierde una vida.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <EnVivo conectado={canal.conectado} />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1.5 font-semibold"><Users size={14} />{jugadores.length} {jugadores.length === 1 ? 'jugador' : 'jugadores'}</span>
        {s.tv && s.fase !== 'config' && <ModoTv url={urlTv} />}
      </div>

      {s.fase === 'config' ? (
        <div className="space-y-5">
          <section className={ui.tarjeta}>
            <p className="text-[18px] font-bold">¿Con qué se juega?</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {[['pelota', '🏐', 'Con pelota'], ['celular', '📱', 'Con celulares']].map(([v, icono, texto]) => (
                <button key={v} onClick={() => cambiar(x => { x.modo = v })}
                  className={`flex h-20 flex-col items-center justify-center rounded-2xl border-2 text-[16px] font-bold transition ${(s.modo || 'celular') === v ? 'border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)] text-[color:var(--sno-acento-2)]' : 'border-slate-200 bg-white text-slate-600'}`}>
                  <span className="text-[26px] leading-none">{icono}</span><span className="mt-1">{texto}</span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-[13px] text-slate-500">{conPelota(s)
              ? 'Se pasan una pelota (o un peluche, lo que haya) en círculo. Tu teléfono y la TV muestran la categoría y hacen el tictac; cuando explota, vos marcás quién la tenía. No hace falta que cada quien tenga el celular en la mano.'
              : 'La papa viaja de celular en celular: a quien le llega, toca a quién se la pasa. Sirve si no hay nada que pasar o no están todos juntos.'}</p>
          </section>
          <PreguntaTv s={s} cambiar={cambiar} url={urlTv}
            textoTv="Abrí «Modo TV» en la tele: muestra quién tiene la papa, la categoría, las vidas y la explosión."
            textoSinTv="Todo se ve en los teléfonos y el tuyo anuncia cada ronda en voz alta." />
          <section className={`${ui.tarjeta} space-y-5`}>
            <Opciones titulo="Vidas por jugador" valor={s.vidasIni} opciones={[[1, '1'], [2, '2'], [3, '3'], [5, '5']]} cambiar={v => cambiar(x => { x.vidasIni = v })} />
            <Opciones titulo="Mecha (cuánto puede durar la papa)" valor={s.mecha} opciones={[['corta', '10–25 s'], ['normal', '15–45 s'], ['larga', '30–60 s']]} cambiar={v => cambiar(x => { x.mecha = v })} />
            <Opciones titulo="Reto para el que explota" valor={!!s.retos} opciones={[[true, '🎭 Con reto'], [false, 'Sin reto']]} cambiar={v => cambiar(x => { x.retos = v })} />
            {conPelota(s) ? (
              <div>
                <p className="mb-2 text-[13px] font-bold text-slate-500">¿Quiénes juegan? ({elegidos().length})</p>
                <div className="flex flex-wrap gap-2">
                  {invitados.map(i => {
                    const on = elegidos().some(e => e.persona_id === i.persona_id)
                    return <button key={i.persona_id} onClick={() => alternarElegido(i.persona_id)}
                      className={`h-10 rounded-full border px-3.5 text-[14px] font-semibold transition ${on ? 'border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)] text-[color:var(--sno-acento-2)]' : 'border-slate-200 text-slate-400 line-through'}`}>{primerNombre(i.nombre)}</button>
                  })}
                </div>
                <p className="mt-1.5 text-[12px] text-slate-500">Tocá un nombre para sacarlo o volverlo a meter. Vos también podés jugar: tu teléfono queda en el centro.</p>
              </div>
            ) : <TambienJuego s={s} cambiar={cambiar} invitados={invitados} nota="Si jugás, la papa te llega aquí mismo." />}
            <ModoPrueba s={s} cambiar={cambiar} />
          </section>
          {!conPelota(s) && <div className="flex flex-wrap gap-2">
            {jugadores.length ? jugadores.map(([id, j]) => <span key={id} className="rounded-full border border-slate-200 px-3 py-1.5 text-[14px] font-semibold">{esBot(id) ? '🤖 ' : ''}{j.nombre}</span>)
              : <p className="w-full rounded-2xl border border-dashed border-slate-200 p-4 text-center text-[14px] text-slate-500">Todavía nadie entró. Pediles que abran su enlace y toquen «🎮 Juegos».</p>}
          </div>}
          <button onClick={empezar} disabled={total < 2} className={`${ui.btn} h-14 w-full text-base`}><Play size={19} />Prender la papa</button>
          {total < 2 && <p className="-mt-3 text-center text-[13px] text-slate-500">Se necesitan al menos 2 jugadores.</p>}
        </div>
      ) : (
        <ModoJugador terminado={s.fase === 'fin'} activo={!!s.yo && !conPelota(s)} nombre={invitados.find(i => i.persona_id === s.yo)?.nombre?.split(' ')[0]} controles={<>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => cambiar(x => { x.vozAqui = !x.vozAqui })} className={ui.btnMini}>{s.vozAqui ? <><Volume2 size={14} />Voz aquí: sí</> : <><VolumeX size={14} />Voz aquí: no</>}</button>
            {conPelota(s) && s.fase === 'jugando' && <button onClick={otraCategoria} className={ui.btnMini}><Shuffle size={14} />Otra categoría</button>}
            {s.fase !== 'fin' && <button onClick={terminar} className={ui.btnMini}><Square size={13} />Terminar</button>}
          </div>
          {s.fase === 'boom' && (vivos(s).length > 1
            ? <button onClick={() => siguienteRonda(s.ronda)} className={`${ui.btn} h-14 w-full text-base`}><Play size={19} />Iniciar la siguiente ronda</button>
            : <button onClick={() => siguienteRonda(s.ronda)} className={`${ui.btn} h-14 w-full text-base`}><Trophy size={19} />Ver al ganador</button>)}
          {s.fase === 'boom' && <p className="-mt-2 text-center text-[13px] text-slate-500">{s.boom?.reto ? 'Cuando cumpla el reto, tocá el botón.' : 'Cuando estén listos, tocá el botón.'}</p>}
          {s.fase === 'fin' && <button onClick={() => cambiar(x => { x.fase = 'config'; x.banner = null })} className={`${ui.btn} w-full`}><RotateCcw size={17} />Jugar otra vez</button>}
        </>}>
          <PartidaPapa s={publico(s)} yoId={conPelota(s) ? null : s.yo || null} accion={(tipo, d) => tipo === 'pasar' && s.yo && pasar(s.yo, d.a)}
            sonar={s.vozAqui !== false} onQuien={marcarQuien} />
        </ModoJugador>
      )}
      <Cartel banner={s.banner} />
    </div>
  )
}
