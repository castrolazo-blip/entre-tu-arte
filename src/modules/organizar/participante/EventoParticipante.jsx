import { useMemo, useState } from 'react'
import toast from 'react-hot-toast'
import { ArrowLeft, Check, Lock, CalendarPlus, Download, Loader2, Vote, PartyPopper, Clock } from 'lucide-react'
import { ui } from '../marca.jsx'
import { FondoFoto } from '../FotoEvento.jsx'
import { esRifa } from '../rifas.js'
import { calcularReparto, conSigno, dinero, itemsCuenta } from '../gastos.js'
import Calendario from '../Calendario.jsx'
import AmigoParticipante from './AmigoParticipante.jsx'
import EncargosParticipante from './EncargosParticipante.jsx'
import ComidaParticipante from './ComidaParticipante.jsx'
import GastosParticipante from './GastosParticipante.jsx'
import RifasParticipante from './RifasParticipante.jsx'
import AlbumParticipante from './AlbumParticipante.jsx'
import Camara from './Camara.jsx'
import Jugador from '../juegos/Jugador.jsx'
import { ResumenMio, RankingPlegado } from '../juegos/Resumen.jsx'
import { bloquear, desbloquear, marcarListo, votar, mensajeError, subirFotoAlbum, esDeGaleria } from '../servicio.js'
import { fechasEvento, periodo, horario, fechaLarga, fechaCorta, choca, textoBloqueo, enlaceGoogle, descargarIcs, hhmm } from '../fechas.js'

const ESTADO_HERO = {
  disponibilidad: 'Buscando la fecha', votacion: 'Votando la fecha', cerrada: 'Votación cerrada', confirmado: 'Fecha confirmada',
}
const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
const fechaHero = f => { const d = new Date(`${f}T12:00:00`); return `${DIAS_CORTOS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}` }

// Vista del evento para el invitado: foto grande, datos clave y «Organizar el plan» en tarjetas.
// Cada tarjeta abre su sección (seccion = fecha | comida | lleva | cuenta | rifa | amigo).
export default function EventoParticipante({ ev, token, bloqueos, hoy, otros = [], onBloqueos, recargar, volver, seccion, abrir, irCalendario, misPlanes = 1 }) {
  const t = tarjetas(ev, bloqueos)
  const [camara, setCamara] = useState(false)
  const [jugando, setJugando] = useState(false)   // durante una partida, la pantalla de juegos va limpia
  const quedanFotos = ev.fotos_max ? Math.max(0, ev.fotos_max - (ev.fotos || []).filter(f => f.mia && !esDeGaleria(f.ruta)).length) : 0
  async function alTomar(blob) {
    try { await subirFotoAlbum(token, ev.id, blob) }
    catch (err) { toast.error(mensajeError(err)); throw err }
  }
  if (seccion && t.some(x => x.id === seccion)) {
    return (
      <div className="space-y-4">
        <button onClick={() => abrir(null)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500"><ArrowLeft size={16} />{ev.titulo}</button>
        {seccion === 'fecha' && <>
          {ev.estado === 'disponibilidad' && <Disponibilidad ev={ev} token={token} bloqueos={bloqueos} hoy={hoy} otros={otros} onBloqueos={onBloqueos} recargar={recargar} />}
          {(ev.estado === 'votacion' || ev.estado === 'cerrada') && <Votacion ev={ev} token={token} bloqueos={bloqueos} recargar={recargar} />}
          {ev.estado === 'confirmado' && <Confirmado ev={ev} />}
        </>}
        {seccion === 'comida' && <ComidaParticipante ev={ev} token={token} recargar={recargar} />}
        {seccion === 'lleva' && <EncargosParticipante ev={ev} token={token} recargar={recargar} />}
        {seccion === 'cuenta' && <GastosParticipante ev={ev} />}
        {seccion === 'rifa' && <RifasParticipante ev={ev} />}
        {seccion === 'album' && ev.fotos_max && <AlbumParticipante ev={ev} token={token} recargar={recargar} />}
        {seccion === 'juegos' && <><Jugador ev={ev} alJugar={setJugando} />{!jugando && <div className="mt-6"><RankingPlegado><ResumenMio ev={ev} token={token} /></RankingPlegado></div>}</>}
        {seccion === 'amigo' && ev.amigo && <AmigoParticipante s={ev.amigo} token={token} evento={ev.titulo} recargar={recargar} />}
      </div>
    )
  }

  const invitados = (ev.reparto || []).length
  const accion = accionPrincipal(ev)
  return (
    <div>
      {/* Hero con la foto del evento */}
      <section className="relative -mx-4 overflow-hidden sm:mx-0 sm:rounded-3xl">
        <FondoFoto eventoId={ev.id} />
        <div className="relative flex min-h-[440px] flex-col justify-end px-5 pb-6 pt-28">
          <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.18em] text-white/90">
            <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--sno-acento)]" />{ESTADO_HERO[ev.estado] || ''}
          </p>
          <h1 className="mt-3 text-[40px] font-bold leading-[0.98] tracking-[-0.035em] text-white [text-wrap:balance]">{ev.titulo}</h1>
          <p className="mt-4 text-[17px] font-semibold text-white">
            {ev.estado === 'confirmado' && ev.fecha_elegida ? fechaHero(ev.fecha_elegida) : periodo(ev.desde, ev.hasta)}
            <span className="mx-2 text-white/50">/</span>{horario(ev)}
          </p>
          {ev.lugar && <p className="mt-1 text-white/80">{ev.lugar}</p>}
          <div className="mt-6 grid grid-cols-2 gap-3">
            {accion.enlace
              ? <a href={accion.enlace} target="_blank" rel="noreferrer" className="inline-flex h-14 items-center justify-center rounded-2xl bg-[color:var(--sno-acento)] px-3 text-center text-[16px] font-bold text-[#160a05]">{accion.texto}</a>
              : <button onClick={() => abrir(accion.seccion)} className="inline-flex h-14 items-center justify-center rounded-2xl bg-[color:var(--sno-acento)] px-3 text-center text-[16px] font-bold text-[#160a05]">{accion.texto}</button>}
            <button onClick={volver} className="inline-flex h-14 items-center justify-center rounded-2xl border border-white/30 bg-black/30 px-3 text-[16px] font-bold text-white backdrop-blur">Mis planes ({misPlanes})</button>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between border-b border-slate-200 py-5">
        <p className="text-[17px]"><b>{invitados}</b> <span className="text-slate-500">{invitados === 1 ? 'invitado' : 'invitados'}</span></p>
        <button onClick={irCalendario} className="text-[17px] font-semibold text-[color:var(--sno-acento)]">Mi calendario</button>
      </div>
      {ev.descripcion && <p className="mt-5 whitespace-pre-line text-[15px] text-slate-500">{ev.descripcion}</p>}

      <h2 className="mt-7 text-[28px] font-bold tracking-[-0.03em]">Organizar el plan</h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {t.map(x => (
          <button key={x.id} onClick={() => (x.id === 'recuerdo' ? (quedanFotos ? setCamara(true) : abrir('album')) : abrir(x.id))}
            className={`relative min-h-[108px] rounded-2xl border p-4 text-left transition hover:border-[color:var(--sno-acento)] ${x.destacada ? 'border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)]' : 'border-slate-200 bg-white'}`}>
            {x.pendiente && <span className="absolute right-3.5 top-3.5 h-2.5 w-2.5 rounded-full bg-[color:var(--sno-acento)]" aria-label="Te falta algo aquí" />}
            <span className="block pr-4 text-[18px] font-bold leading-tight">{x.titulo}</span>
            <span className={`mt-2 block text-[15px] leading-snug ${x.pendiente ? 'font-semibold text-[color:var(--sno-acento-2)]' : 'text-slate-500'}`}>{x.estado}</span>
          </button>
        ))}
      </div>
      <p className="mt-6 flex items-center gap-1.5 text-[12px] text-slate-400"><Lock size={13} />Tu calendario es privado. El punto naranja marca lo que te falta.</p>
      {camara && <Camara quedan={quedanFotos} onFoto={alTomar} cerrar={() => { setCamara(false); recargar() }} />}
    </div>
  )
}

// Botón principal del hero según el momento del evento
function accionPrincipal(ev) {
  if (ev.estado === 'disponibilidad') return { texto: ev.respondio ? 'Ver mis fechas' : 'Marcar mis fechas', seccion: 'fecha' }
  if (ev.estado === 'votacion') return { texto: ev.mi_voto ? 'Ver mi voto' : 'Votar la fecha', seccion: 'fecha' }
  if (ev.estado === 'confirmado' && ev.fecha_elegida) return { texto: 'Agregar al calendario', enlace: enlaceGoogle(ev, ev.fecha_elegida) }
  return { texto: 'Ver la fecha', seccion: 'fecha' }
}

// Tarjetas de «Organizar el plan»: solo las que el organizador activó
function tarjetas(ev) {
  const t = []
  const fecha = ev.estado === 'disponibilidad' ? (ev.respondio ? ['Ya marcaste tus fechas', false] : ['Marcá cuándo no podés', true])
    : ev.estado === 'votacion' ? (ev.mi_voto ? [`Votaste: ${fechaCorta(ev.mi_voto)}`, false] : ['¡Votá la fecha!', true])
    : ev.estado === 'cerrada' ? ['Esperando la confirmación', false]
    : ['Ver calendario', false]
  t.push({ id: 'fecha', titulo: 'Fecha y hora', estado: fecha[0], pendiente: fecha[1] })

  const c = ev.comida
  if (c?.modo) {
    const abierta = Object.values(c).find(q => q.estado === 'abierta' && !q.mi_voto)
    const decidido = c.menu?.estado === 'cerrada' ? c.menu.resultado : c.modo.estado === 'cerrada' ? c.modo.resultado : null
    t.push({ id: 'comida', titulo: '¿Qué comemos?', estado: abierta ? '¡Votá!' : decidido || 'En votación', pendiente: !!abierta })
  }

  const items = (ev.encargos || []).filter(i => !esRifa(i))
  if (items.length) {
    const mios = items.filter(i => i.responsables.some(r => r.yo))
    const faltan = items.filter(i => (i.cupos == null ? !i.responsables.length : i.responsables.length < i.cupos)).length
    t.push({ id: 'lleva', titulo: '¿Quién lleva qué?', estado: mios.length ? `Llevás: ${mios.map(i => i.nombre).join(', ')}` : faltan ? `${faltan} ${faltan === 1 ? 'pendiente' : 'pendientes'}` : 'Todo cubierto ✓', pendiente: !mios.length && faltan > 0 })
  }

  if (ev.amigo) {
    const a = ev.amigo
    t.push({ id: 'amigo', titulo: 'Amigo secreto', estado: a.estado !== 'sorteado' ? 'Todavía no se sortea' : a.visto ? 'Ver a quién te tocó' : '¡Descubrí a quién te tocó!', pendiente: a.estado === 'sorteado' && !a.visto })
  }

  const rifas = (ev.encargos || []).filter(esRifa)
  if (rifas.length) {
    const gane = rifas.some(r => r.responsables.some(x => x.yo))
    const ultima = rifas[rifas.length - 1]
    t.push({ id: 'rifa', titulo: rifas.length > 1 ? 'Rifas' : 'Rifa', estado: gane ? '🏆 ¡Sos el ganador!' : ultima.responsables[0] ? `Ganó: ${ultima.responsables[0].nombre}` : 'Todavía no se rifa', pendiente: false })
  }

  if (ev.fotos_max) {
    const fotos = ev.fotos || []
    const quedan = Math.max(0, ev.fotos_max - fotos.filter(f => f.mia && !esDeGaleria(f.ruta)).length)
    t.push({ id: 'recuerdo', titulo: '📸 Crea tu recuerdo', estado: quedan ? `Te ${quedan === 1 ? 'queda 1 toma' : `quedan ${quedan} tomas`}` : 'Ya usaste tus tomas', pendiente: quedan > 0, destacada: true })
    t.push({ id: 'album', titulo: 'Álbum del evento', estado: fotos.length ? `${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}` : 'Todavía sin fotos', pendiente: false })
  }

  t.push({ id: 'juegos', titulo: '🎮 Juegos', estado: 'Bingo, marca, impostor, rápido, stop · ranking', pendiente: false })

  const r = calcularReparto((ev.reparto || []).map(p => ({ ...p, pagado: Number(p.pagado) })), itemsCuenta((ev.encargos || []).filter(i => !esRifa(i))))
  if (r.total) {
    const yo = (ev.reparto || []).find(p => p.yo)
    const mio = yo ? r.saldos[yo.id] || 0 : 0
    t.push({ id: 'cuenta', titulo: 'La cuenta', estado: yo ? `Tu total: ${conSigno(mio)}` : `${dinero(r.total)} en gastos`, pendiente: mio < 0 })
  }
  return t
}

// ── Paso 1: marcar cuándo NO puede ──────────────────────────────────────────
function Disponibilidad({ ev, token, bloqueos, hoy, otros = [], onBloqueos, recargar }) {
  const [modo, setModo] = useState('horario')      // horario del evento · todo el día
  const [ocupado, setOcupado] = useState(() => new Set())
  const [enviando, setEnviando] = useState(false)
  const posibles = useMemo(() => new Set(fechasEvento(ev)), [ev])
  const vencido = ev.fecha_limite && hoy > ev.fecha_limite

  const porFecha = useMemo(() => {
    const m = {}
    for (const b of bloqueos) (m[b.fecha] ||= []).push(b)
    return m
  }, [bloqueos])
  // Otros eventos ya confirmados ese día a una hora que choca: cuentan como ocupado (no se pueden desmarcar)
  const confirmados = useMemo(() => {
    const m = {}
    for (const o of otros) {
      if (o.id === ev.id || o.estado !== 'confirmado' || !o.fecha_elegida) continue
      if (choca({ desde: hhmm(o.hora_inicio), hasta: hhmm(o.hora_fin) }, ev)) (m[o.fecha_elegida] ||= []).push(o.titulo)
    }
    return m
  }, [otros, ev])
  const noPuedo = f => !!confirmados[f] || (porFecha[f] || []).some(b => choca(b, ev))
  const marcadas = [...posibles].filter(f => f >= hoy && noPuedo(f)).length
  const futuras = [...posibles].filter(f => f >= hoy).length

  async function tocar(fecha) {
    if (confirmados[fecha]) { toast(`Ese día ya tenés: ${confirmados[fecha].join(', ')}`, { icon: '🎉' }); return }
    if (ocupado.has(fecha)) return
    setOcupado(s => new Set(s).add(fecha))
    try {
      const chocan = (porFecha[fecha] || []).filter(b => choca(b, ev))
      if (chocan.length) {
        const ids = chocan.map(b => b.id)
        await desbloquear(token, ids)
        onBloqueos(l => l.filter(b => !ids.includes(b.id)))
        if (chocan.some(b => hhmm(b.desde) !== hhmm(ev.hora_inicio) || hhmm(b.hasta) !== hhmm(ev.hora_fin))) {
          toast('Lo quitamos de tu calendario: también cuenta para tus otros eventos ese día.', { icon: '🗓️', duration: 5000 })
        }
      } else {
        const [desde, hasta] = modo === 'dia' ? [null, null] : [hhmm(ev.hora_inicio), hhmm(ev.hora_fin)]
        const id = await bloquear(token, fecha, desde, hasta)
        onBloqueos(l => [...l, { id, fecha, desde, hasta }])
      }
    } catch (e) { toast.error(mensajeError(e)) }
    finally { setOcupado(s => { const n = new Set(s); n.delete(fecha); return n }) }
  }

  async function listo() {
    setEnviando(true)
    try { await marcarListo(token, ev.id); await recargar(); toast.success('¡Gracias! Tu disponibilidad quedó guardada.') }
    catch (e) { toast.error(mensajeError(e)) }
    finally { setEnviando(false) }
  }

  return (
    <div className={ui.tarjeta}>
      <h3 className="text-lg font-bold">Mi disponibilidad privada</h3>
      <p className="mt-1 text-[15px] text-slate-600">Tocá los días en que <b>no podés</b> ({horario(ev).toLowerCase()}). Tocá otra vez para desmarcar.</p>
      {ev.fecha_limite && (
        <p className={`mt-3 flex items-center gap-1.5 text-sm font-semibold ${vencido ? 'text-rose-700' : 'text-amber-700'}`}>
          <Clock size={15} />{vencido ? 'El plazo era el ' : 'Plazo: '}{fechaLarga(ev.fecha_limite, { mayus: false })}
        </p>
      )}

      <div className="mt-4 rounded-2xl bg-slate-50 p-1.5 text-[13px] font-semibold">
        <p className="px-2 pb-1.5 pt-1 text-slate-500">Al tocar un día, marco que no puedo:</p>
        <div className="grid grid-cols-2 gap-1">
          {[['horario', 'Solo a esa hora'], ['dia', 'Todo el día']].map(([k, t]) => (
            <button key={k} onClick={() => setModo(k)} className={`h-10 rounded-xl transition ${modo === k ? 'bg-white text-teal-800 shadow-sm ring-1 ring-teal-700/30' : 'text-slate-500'}`}>{t}</button>
          ))}
        </div>
      </div>

      <div className="mt-5">
        <Calendario desde={ev.desde} hasta={ev.hasta} onTocar={tocar} celda={f => {
          if (!posibles.has(f) || f < hoy) return { activa: false }
          const no = noPuedo(f)
          const otraHora = !no && (porFecha[f] || []).length > 0
          return {
            activa: true,
            titulo: confirmados[f] ? `Ya tenés: ${confirmados[f].join(', ')}` : no ? 'No puedo' : otraHora ? `Tenés algo a otra hora: ${(porFecha[f] || []).map(textoBloqueo).join(', ')}` : 'Disponible',
            clase: `${no ? 'bg-rose-500 text-white line-through decoration-2' : 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200'} ${ocupado.has(f) ? 'opacity-50' : ''}`,
            marca: confirmados[f] ? <span className="block text-[9px] leading-none">🎉</span> : otraHora ? <span className="block h-1.5 w-1.5 rounded-full bg-amber-500" /> : null,
          }
        }} />
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] font-semibold text-slate-600">
        <span className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-rose-500" />No puedo</span>
        <span className="flex items-center gap-1.5"><span className="h-3.5 w-3.5 rounded bg-emerald-50 ring-1 ring-emerald-200" />Disponible</span>
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" />Ocupado a otra hora (no afecta)</span>
        {Object.keys(confirmados).length > 0 && <span className="flex items-center gap-1.5">🎉 Otro evento ya confirmado</span>}
      </div>

      <p className="mt-5 flex gap-2 rounded-2xl bg-teal-50 p-3 text-[13px] text-teal-900">
        <Lock size={16} className="mt-0.5 shrink-0" />
        <span>Solo vos ves tu calendario. El organizador solo ve cuántas personas pueden cada día, nunca quién ni por qué. Lo que marcás también se aplica a tus otros eventos.</span>
      </p>

      {ev.respondio ? (
        <div className="mt-5 rounded-2xl bg-emerald-50 p-4 text-emerald-900">
          <p className="flex items-center gap-2 font-bold"><Check size={18} />¡Listo! Tu disponibilidad quedó registrada.</p>
          <p className="mt-1 text-sm">Podés seguir cambiando tus días mientras se recogen las fechas. Te avisaremos cuando toque votar.</p>
        </div>
      ) : (
        <>
          {marcadas > 0 && <p className="mt-5 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900">Ya pusimos los días que marcaste antes{Object.keys(confirmados).length ? ' y tus eventos confirmados' : ''}. Revisá si falta alguno y tocá «Listo».</p>}
          <button onClick={listo} disabled={enviando} className={`${ui.btn} mt-5 h-14 w-full text-base`}>
            {enviando ? <Loader2 className="animate-spin" size={19} /> : <Check size={19} />}
            {marcadas ? `Listo, no puedo ${marcadas} ${marcadas === 1 ? 'día' : 'días'}` : 'Puedo todos estos días'}
          </button>
          <p className="mt-2 text-center text-[12px] text-slate-500">Hasta que confirmés, contás como «sin respuesta» (no como disponible). {futuras} días posibles.</p>
        </>
      )}
    </div>
  )
}

// ── Paso 2: votar ────────────────────────────────────────────────────────────
function Votacion({ ev, token, bloqueos, recargar }) {
  const [enviando, setEnviando] = useState(null)
  const abierta = ev.estado === 'votacion'

  async function elegir(fecha) {
    if (!abierta || enviando) return
    setEnviando(fecha)
    try { await votar(token, ev.id, fecha); await recargar(); toast.success('¡Voto guardado!') }
    catch (e) { toast.error(mensajeError(e)) }
    finally { setEnviando(null) }
  }

  return (
    <div className={ui.tarjeta}>
      <h3 className="flex items-center gap-2 text-lg font-bold"><Vote size={20} className="text-sky-700" />
        {ev.ronda > 1 ? 'Desempate: ¿qué fecha preferís?' : '¿Qué fecha preferís?'}</h3>
      <p className="mt-1 text-[15px] text-slate-600">
        {abierta ? 'Son las fechas en que más personas pueden. Elegí una; podés cambiarla mientras la votación siga abierta.'
                 : 'La votación cerró. El organizador va a confirmar la fecha y te avisaremos.'}
      </p>
      <div className="mt-4 space-y-2.5">
        {ev.opciones.map(f => {
          const mio = ev.mi_voto === f
          const noPuedo = bloqueos.some(b => b.fecha === f && choca(b, ev))
          return (
            <button key={f} onClick={() => elegir(f)} disabled={!abierta}
              className={`flex w-full items-center gap-3 rounded-2xl border-2 p-4 text-left transition ${mio ? 'border-teal-700 bg-teal-50' : 'border-slate-200 bg-white'} ${abierta ? 'hover:border-teal-700/60' : 'cursor-default'}`}>
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 ${mio ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300'}`}>
                {enviando === f ? <Loader2 size={13} className="animate-spin" /> : mio && <Check size={14} strokeWidth={3} />}
              </span>
              <span className="flex-1">
                <span className="block font-bold">{fechaLarga(f)}</span>
                <span className="block text-[13px] text-slate-500">{horario(ev)}</span>
                {noPuedo && <span className="mt-1 block text-[12px] font-semibold text-rose-600">Marcaste que no podés este día</span>}
              </span>
            </button>
          )
        })}
      </div>
      {ev.mi_voto && <p className="mt-4 text-center text-sm font-semibold text-teal-800">Tu voto: {fechaLarga(ev.mi_voto)}</p>}
    </div>
  )
}

// ── Paso 3: fecha confirmada ─────────────────────────────────────────────────
function Confirmado({ ev }) {
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6">
      <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.18em] text-[color:var(--sno-acento-2)]"><PartyPopper size={17} />Fecha confirmada</p>
      <p className="mt-3 text-[28px] font-bold leading-tight tracking-[-0.03em]">{fechaLarga(ev.fecha_elegida)}</p>
      <p className="mt-1 text-slate-500">{horario(ev)}{ev.lugar ? ` · ${ev.lugar}` : ''}</p>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">
        <a href={enlaceGoogle(ev, ev.fecha_elegida)} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-[color:var(--sno-acento)] font-bold text-[#160a05]"><CalendarPlus size={18} />Google Calendar</a>
        <button onClick={() => descargarIcs(ev, ev.fecha_elegida)} className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 font-semibold"><Download size={18} />iPhone / Outlook</button>
      </div>
    </div>
  )
}
