import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Eye, Camera, X, ArrowLeft, Pencil, Loader2, MessageCircle, Copy, Check, Vote, Trophy, CalendarPlus, RotateCcw, Ban, Trash2, List, CalendarDays, Lock, ExternalLink } from 'lucide-react'
import { ui, ChipEstado } from '../marca.jsx'
import Calendario from '../Calendario.jsx'
import AmigoSecreto from './AmigoSecreto.jsx'
import Encargados from './Encargados.jsx'
import QueComemos from './QueComemos.jsx'
import Rifas from './Rifas.jsx'
import Album from './Album.jsx'
import Juegos from '../juegos/Juegos.jsx'
import { FondoFoto } from '../FotoEvento.jsx'
import { subirFotoEvento, quitarFotoEvento, resultadosComida, encargosDe, amigoDeEvento, fotosDe } from '../servicio.js'
import { esRifa } from '../rifas.js'
import { dinero, aCentavos } from '../gastos.js'
import { cargarEvento, actualizarEvento, abrirVotacion, borrarEvento, mensajeError } from '../servicio.js'
import { periodo, diasTexto, horario, fechaLarga, fechaCorta, diaSemana, DIAS, enlaceGoogle, hace, rangoCon } from '../fechas.js'
import { enlacePersonal, urlWhatsApp, mensajesPara, textoStatus, textoInvitacionGeneral, diasPendientes, cuandoEs, textoRecordatorioGrupo } from '../whatsapp.js'

const MAX_OPCIONES = 6

export default function DetalleEvento() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [d, setD] = useState(null)
  const [error, setError] = useState('')
  const [trabajando, setTrabajando] = useState(false)
  const [seleccion, setSeleccion] = useState(null)   // fechas elegidas para votar
  const [vista, setVista] = useState('lista')
  const [params, setParams] = useSearchParams()
  const seccion = params.get('s')
  const abrir = x => { const p = new URLSearchParams(params); if (x) p.set('s', x); else p.delete('s'); setParams(p); window.scrollTo({ top: 0 }) }
  const [fotoV, setFotoV] = useState(() => String(Date.now()))
  const [resumen, setResumen] = useState({})
  // Datos para el resumen de cada tarjeta (se refrescan al volver de una sección)
  const hayResumen = Object.keys(resumen).length > 0
  useEffect(() => {
    if (seccion && hayResumen) return
    let vivo = true
    const ok = pr => pr.catch(() => null)
    Promise.all([ok(resultadosComida(id)), ok(encargosDe(id)), ok(amigoDeEvento(id)), ok(fotosDe(id))])
      .then(([comida, encargos, amigo, fotos]) => { if (vivo) setResumen({ comida, encargos, amigo, fotos }) })
    return () => { vivo = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, seccion])

  const recargar = useCallback(async () => {
    try { setD(await cargarEvento(id)); setError('') } catch (e) { setError(mensajeError(e)) }
  }, [id])
  useEffect(() => { recargar() }, [recargar])
  useEffect(() => {
    const alVolver = () => { if (document.visibilityState === 'visible') recargar() }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [recargar])

  const calculo = useMemo(() => {
    if (!d) return null
    const n = d.invitados.length
    const respondieron = d.invitados.filter(i => i.respondio_en).length
    const futuras = d.fechas.filter(f => f.fecha >= d.hoy)
    const ranking = [...futuras].sort((a, b) => b.pueden - a.pueden || a.no_pueden - b.no_pueden || a.fecha.localeCompare(b.fecha))
    const todos = ranking.filter(f => n > 0 && f.pueden === n)
    // Resumen por día de la semana: en cuántas de sus fechas nadie tiene conflicto
    const semana = {}
    for (const f of futuras) {
      const s = (semana[diaSemana(f.fecha)] ||= { total: 0, libres: 0, pueden: 0 })
      s.total++; if (f.no_pueden === 0) s.libres++; s.pueden += f.pueden
    }
    return { n, respondieron, ranking, todos, semana, porFecha: Object.fromEntries(d.fechas.map(f => [f.fecha, f])) }
  }, [d])

  // Selección inicial para la votación: las fechas en que todos pueden (o las mejores)
  useEffect(() => {
    if (!calculo || seleccion) return
    const base = calculo.todos.length >= 2 ? calculo.todos : calculo.ranking
    setSeleccion(base.slice(0, Math.min(3, MAX_OPCIONES)).map(f => f.fecha))
  }, [calculo, seleccion])

  if (error) return <p className="rounded-2xl bg-rose-50 p-4 text-rose-800">{error}</p>
  if (!d || !calculo) return <div className="mt-10 flex justify-center"><Loader2 className="animate-spin text-teal-700" /></div>

  const ev = d.evento
  const { n, respondieron, ranking, todos, semana, porFecha } = calculo
  const sel = seleccion || []
  const alternarSel = f => setSeleccion(l => (l.includes(f) ? l.filter(x => x !== f) : l.length >= MAX_OPCIONES ? (toast.error(`Máximo ${MAX_OPCIONES} opciones`), l) : [...l, f]))

  async function ejecutar(fn, ok) {
    setTrabajando(true)
    try { await fn(); await recargar(); if (ok) toast.success(ok) }
    catch (e) { toast.error(mensajeError(e)) }
    finally { setTrabajando(false) }
  }
  const confirmarFecha = f => {
    if (!window.confirm(`¿Confirmar «${ev.titulo}» para el ${fechaLarga(f, { mayus: false })}?`)) return
    ejecutar(() => actualizarEvento(ev.id, { estado: 'confirmado', fecha_elegida: f }), '¡Fecha confirmada! Avisale a cada invitado por WhatsApp.')
  }
  // Fecha puesta a mano por el organizador (sin disponibilidad ni votación)
  const fijarFecha = f => {
    if (!f) { toast.error('Elegí la fecha'); return }
    if (!window.confirm(`¿Confirmar «${ev.titulo}» para el ${fechaLarga(f, { mayus: false })}?`)) return
    ejecutar(() => actualizarEvento(ev.id, { ...rangoCon(ev, f), estado: 'confirmado', fecha_elegida: f }), '¡Fecha confirmada! Avisale a cada invitado por WhatsApp.')
  }
  const votar = opciones => {
    if (opciones.length < 2) { toast.error('Elegí al menos 2 fechas (o confirmá una directamente)'); return }
    ejecutar(() => abrirVotacion(ev.id, [...opciones].sort()), 'Votación abierta. Enviá el aviso a cada invitado.')
  }
  const cambiarEstado = (estado, texto, extra = {}) => {
    if (texto && !window.confirm(texto)) return
    ejecutar(() => actualizarEvento(ev.id, { estado, ...extra }))
  }

  // Recordatorio del evento confirmado: qué lleva cada quien y qué falta (solo si hay lista de encargos)
  const nombreDe = pid => d.invitados.find(i => i.persona_id === pid)?.nombre || ''
  const cosas = (resumen.encargos || []).filter(i => !esRifa(i))
  const items = cosas.map(i => ({ nombre: i.nombre, cupos: i.cupos, nombres: i.responsables.map(nombreDe).filter(Boolean) }))
  const recordar = ev.estado === 'confirmado' && ev.fecha_elegida && cosas.length && cuandoEs(ev.fecha_elegida, d.hoy) ? {
    hoy: d.hoy,
    items,
    de: pid => ({ lleva: cosas.filter(i => i.responsables.includes(pid)).map(i => i.nombre), items }),
  } : null

  const tarjetas = tarjetasAdmin(ev, d, calculo, resumen)
  const actual = seccion && tarjetas.find(x => x.id === seccion)

  if (actual) {
    return (
      <div className="space-y-4">
        <button onClick={() => abrir(null)} className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500"><ArrowLeft size={16} />{ev.titulo}</button>
        {seccion === 'invitados' && <>
      {/* Status: quién ya actualizó y quién no */}
      {ev.estado !== 'cancelado' && ev.estado !== 'confirmado' && <Status ev={ev} invitados={d.invitados} />}
      {/* Invitados */}
      <Invitados ev={ev} invitados={d.invitados} recordar={recordar} />
        </>}
        {seccion === 'fecha' && <>
      {ev.estado === 'confirmado' && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[color:var(--sno-acento-2)]">Fecha confirmada</p>
          <p className="mt-2 text-[28px] font-bold tracking-[-0.03em]">{fechaLarga(ev.fecha_elegida)}</p>
          <p className="text-slate-500">{horario(ev)}{ev.lugar ? ` · ${ev.lugar}` : ''}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={enlaceGoogle(ev, ev.fecha_elegida)} target="_blank" rel="noreferrer" className={ui.btn}><CalendarPlus size={17} />Agregar a mi calendario</a>
            {recordar && <a href={`https://wa.me/?text=${encodeURIComponent(textoRecordatorioGrupo(ev, d.hoy, recordar.items))}`} target="_blank" rel="noreferrer" className={ui.btnSuave}><MessageCircle size={16} className="text-[#25D366]" />Recordatorio al grupo</a>}
            <button disabled={trabajando} onClick={() => cambiarEstado('cerrada', '¿Quitar la confirmación? El evento vuelve a «votación cerrada».', { fecha_elegida: null })} className={ui.btnSuave}><RotateCcw size={16} />Deshacer</button>
          </div>
          <FechaDirecta cambiar hoy={d.hoy} actual={ev.fecha_elegida} trabajando={trabajando} onFijar={fijarFecha} />
          <p className="mt-4 text-sm text-slate-500">{recordar ? 'Cerca del día, mandá el recordatorio al grupo (quién lleva qué y qué falta), o a cada quien con «Recordar» en «Invitados».' : 'Mandá la invitación al grupo con «Invitación al grupo», o a cada invitado con «Avisar fecha» en «Invitados».'}</p>
        </section>
      )}
      {/* Fecha directa: el organizador ya sabe cuándo es */}
      {ev.estado !== 'confirmado' && ev.estado !== 'cancelado' && <FechaDirecta hoy={d.hoy} trabajando={trabajando} onFijar={fijarFecha} />}
      {/* Votación */}
      {(ev.estado === 'votacion' || ev.estado === 'cerrada') && (
        <Votacion ev={ev} d={d} n={n} trabajando={trabajando} confirmarFecha={confirmarFecha} votar={votar}
          cerrar={() => cambiarEstado('cerrada', '¿Cerrar la votación? Ya nadie podrá votar ni cambiar su voto.')}
          reabrir={() => cambiarEstado('votacion')}
          volverADisponibilidad={() => cambiarEstado('disponibilidad', '¿Volver a recoger disponibilidad? Los votos de esta ronda se conservan, pero la votación se cierra.')} />
      )}
      {/* Resultados */}
      {ev.estado !== 'cancelado' && (
        <section className={ui.tarjeta}>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex-1 text-lg font-bold">Resultados</h2>
            <div className="flex rounded-full bg-slate-100 p-1">
              {[['lista', List], ['calendario', CalendarDays]].map(([k, Icono]) => (
                <button key={k} onClick={() => setVista(k)} className={`grid h-8 w-10 place-items-center rounded-full ${vista === k ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-500'}`} aria-label={k}><Icono size={16} /></button>
              ))}
            </div>
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-[13px] text-slate-500"><Lock size={13} />Solo conteos: nadie, ni el administrador, ve quién bloqueó qué día.</p>
          {respondieron < n && <p className="mt-3 rounded-2xl bg-amber-50 p-3 text-sm text-amber-900"><b>{n - respondieron} sin responder.</b> No cuentan como disponibles: los resultados pueden cambiar cuando respondan.</p>}

          {vista === 'calendario' ? (
            <div className="mt-4 max-w-md">
              <Calendario desde={ev.desde} hasta={ev.hasta} onTocar={ev.estado === 'disponibilidad' ? alternarSel : undefined} celda={f => {
                const x = porFecha[f]
                if (!x || f < d.hoy) return { activa: false }
                const tono = n && x.pueden === n ? 'bg-emerald-600 text-white' : x.no_pueden === 0 ? 'bg-emerald-100 text-emerald-900' : x.pueden / (n || 1) >= 0.75 ? 'bg-lime-100 text-lime-900' : x.pueden / (n || 1) >= 0.5 ? 'bg-amber-100 text-amber-900' : 'bg-rose-100 text-rose-900'
                return { activa: true, clase: `${tono} ${sel.includes(f) && ev.estado === 'disponibilidad' ? 'ring-2 ring-sky-600 ring-offset-1' : ''}`, titulo: `${x.pueden}/${n} pueden · ${x.no_pueden} no · ${x.sin_respuesta} sin respuesta`,
                  marca: <span className="text-[9px] font-bold leading-none opacity-80">{x.pueden}/{n}</span> }
              }} />
              <p className="mt-3 text-[12px] text-slate-500">Verde fuerte = todos pueden · verde claro = nadie dijo que no (faltan respuestas) · rojo = varios no pueden.</p>
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {ranking.slice(0, 12).map(f => (
                <FilaFecha key={f.fecha} f={f} n={n} elegible={ev.estado === 'disponibilidad'} elegida={sel.includes(f.fecha)} onElegir={() => alternarSel(f.fecha)} />
              ))}
              {!ranking.length && <p className="text-sm text-slate-500">No quedan fechas futuras en el período.</p>}
              {ranking.length > 12 && <p className="pt-1 text-center text-[13px] text-slate-400">Y {ranking.length - 12} fechas más con menos disponibilidad.</p>}
            </ul>
          )}

          {Object.keys(semana).length > 1 && (
            <div className="mt-5">
              <p className="text-sm font-bold">Por día de la semana</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5, 6, 0].filter(k => semana[k]).map(k => {
                  const s = semana[k]
                  return <span key={k} className={`rounded-2xl px-3 py-2 text-[13px] ${s.libres ? 'bg-emerald-50 text-emerald-900' : 'bg-slate-100 text-slate-600'}`}>
                    <b className="capitalize">{DIAS[k]}</b> · {s.libres}/{s.total} sin conflictos
                  </span>
                })}
              </div>
            </div>
          )}

          {ev.estado === 'disponibilidad' && (
            <div className="mt-5 rounded-2xl bg-sky-50 p-4">
              <p className="font-bold text-sky-900">Siguiente paso: votación</p>
              <p className="mt-1 text-sm text-sky-900/80">Marcá con ✓ las fechas que querés someter a votación ({sel.length} elegidas) o confirmá una directamente.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button disabled={trabajando || sel.length < 2} onClick={() => votar(sel)} className={ui.btn}><Vote size={18} />Abrir votación ({sel.length})</button>
                {sel.length === 1 && <button disabled={trabajando} onClick={() => confirmarFecha(sel[0])} className={ui.btnSuave}><Check size={18} />Confirmar {fechaCorta(sel[0])}</button>}
              </div>
            </div>
          )}
        </section>
      )}
        </>}
        {seccion === 'comida' && <QueComemos ev={ev} numInvitados={d.invitados.length} />}
        {seccion === 'lleva' && <Encargados ev={ev} invitados={d.invitados} parte="lista" />}
        {seccion === 'cuenta' && <Encargados ev={ev} invitados={d.invitados} parte="cuenta" />}
        {seccion === 'rifa' && <Rifas ev={ev} invitados={d.invitados} />}
        {seccion === 'amigo' && <AmigoSecreto ev={ev} invitados={d.invitados} />}
        {seccion === 'album' && <Album ev={ev} invitados={d.invitados} alCambiar={recargar} />}
        {seccion === 'juegos' && <Juegos ev={ev} invitados={d.invitados} />}
      </div>
    )
  }

  return (
    <div>
      <Link to="/organizar/panel" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500"><ArrowLeft size={16} />Mis planes</Link>

      {/* Foto grande con los datos clave */}
      <section className="relative -mx-4 overflow-hidden sm:mx-0 sm:rounded-3xl">
        <FondoFoto eventoId={ev.id} version={fotoV} />
        <div className="absolute right-3 top-3 z-10 flex flex-wrap justify-end gap-1.5">
          <VerComoInvitado ev={ev} invitados={d.invitados} />
          <FotoDelEvento ev={ev} onCambio={() => setFotoV(String(Date.now()))} />
        </div>
        <div className="relative flex min-h-[420px] flex-col justify-end px-5 pb-6 pt-24">
          <p className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.18em] text-white/90">
            <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--sno-acento)]" />{ESTADO_HERO[ev.estado] || ''}
          </p>
          <h1 className="mt-3 text-[40px] font-bold leading-[0.98] tracking-[-0.035em] text-white [text-wrap:balance]">{ev.titulo}</h1>
          <p className="mt-4 text-[17px] font-semibold text-white">
            {ev.estado === 'confirmado' && ev.fecha_elegida ? fechaLarga(ev.fecha_elegida) : `${periodo(ev.desde, ev.hasta)} · ${diasTexto(ev.dias)}`}
            <span className="mx-2 text-white/50">/</span>{horario(ev)}
          </p>
          {ev.lugar && <p className="mt-1 text-white/80">{ev.lugar}</p>}
          {ev.fecha_limite && ev.estado === 'disponibilidad' && <p className="mt-1 text-sm font-semibold text-[color:var(--sno-acento-2)]">Plazo para responder: {fechaLarga(ev.fecha_limite, { mayus: false })}</p>}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <a href={`https://wa.me/?text=${encodeURIComponent(recordar ? textoRecordatorioGrupo(ev, d.hoy, recordar.items) : textoInvitacionGeneral(ev))}`} target="_blank" rel="noreferrer" className="inline-flex h-14 items-center justify-center rounded-2xl bg-[color:var(--sno-acento)] px-3 text-center text-[16px] font-bold text-[#160a05]">{recordar ? '⏰ Recordatorio al grupo' : 'Invitación al grupo'}</a>
            <Link to={`/organizar/panel/evento/${ev.id}/editar`} className="inline-flex h-14 items-center justify-center rounded-2xl border border-white/30 bg-black/30 px-3 text-[16px] font-bold text-white backdrop-blur">Editar plan</Link>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between border-b border-slate-200 py-5">
        <p className="text-[17px]"><b>{respondieron} de {n}</b> <span className="text-slate-500">respondieron</span></p>
        <button onClick={() => abrir('invitados')} className="text-[17px] font-semibold text-[color:var(--sno-acento)]">Invitados ({n})</button>
      </div>

      <h2 className="mt-7 text-[28px] font-bold tracking-[-0.03em]">Organizar el plan</h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {tarjetas.map(x => (
          <button key={x.id} onClick={() => abrir(x.id)} className="relative min-h-[108px] rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-[color:var(--sno-acento)]">
            {x.pendiente && <span className="absolute right-3.5 top-3.5 h-2.5 w-2.5 rounded-full bg-[color:var(--sno-acento)]" aria-label="Pendiente" />}
            <span className="block pr-4 text-[18px] font-bold leading-tight">{x.titulo}</span>
            <span className={`mt-2 block text-[15px] leading-snug ${x.pendiente ? 'font-semibold text-[color:var(--sno-acento-2)]' : 'text-slate-500'}`}>{x.estado}</span>
          </button>
        ))}
      </div>
      <p className="mt-4 text-[12px] text-slate-400">El punto naranja marca lo que te toca hacer a vos.</p>

      <div className="mt-8">
      {/* Más acciones */}
      <section className="flex flex-wrap gap-2">
        {ev.estado !== 'cancelado'
          ? <button disabled={trabajando} onClick={() => cambiarEstado('cancelado', '¿Cancelar el evento? Los invitados dejarán de verlo.', { fecha_elegida: null })} className={ui.btnMini}><Ban size={14} />Cancelar evento</button>
          : <button disabled={trabajando} onClick={() => cambiarEstado('disponibilidad')} className={ui.btnMini}><RotateCcw size={14} />Reactivar</button>}
        <button disabled={trabajando} onClick={async () => {
          if (!window.confirm('¿Eliminar el evento para siempre? Se borran sus invitados y votos (los calendarios de cada persona se conservan).')) return
          try { await borrarEvento(ev.id); toast.success('Evento eliminado'); navigate('/organizar/panel', { replace: true }) } catch (e) { toast.error(mensajeError(e)) }
        }} className={`${ui.btnMini} text-rose-700`}><Trash2 size={14} />Eliminar</button>
      </section>
      </div>
    </div>
  )
}

function Dato({ valor, texto }) {
  return <div className="rounded-2xl bg-slate-50 p-3"><p className="text-xl font-bold">{valor}</p><p className="text-[12px] leading-tight text-slate-500">{texto}</p></div>
}

function FilaFecha({ f, n, elegible, elegida, onElegir }) {
  const pct = n ? Math.round((f.pueden / n) * 100) : 0
  const todos = n > 0 && f.pueden === n
  return (
    <li className={`flex items-center gap-3 rounded-2xl border p-3 ${todos ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-100'}`}>
      {elegible && (
        <button onClick={onElegir} className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg border-2 ${elegida ? 'border-sky-600 bg-sky-600 text-white' : 'border-slate-300 bg-white'}`} aria-label="Elegir para votación">
          {elegida && <Check size={15} strokeWidth={3} />}
        </button>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-bold">{fechaLarga(f.fecha)}</p>
          <p className={`shrink-0 text-lg font-bold ${todos ? 'text-emerald-700' : 'text-slate-700'}`}>{f.pueden}/{n}</p>
        </div>
        <div className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-slate-100">
          <div className="bg-emerald-500" style={{ width: `${pct}%` }} />
          <div className="bg-slate-300" style={{ width: `${n ? (f.sin_respuesta / n) * 100 : 0}%` }} />
          <div className="bg-rose-400" style={{ width: `${n ? (f.no_pueden / n) * 100 : 0}%` }} />
        </div>
        <p className="mt-1 text-[12px] text-slate-500">{pct}% pueden{f.no_pueden ? ` · ${f.no_pueden} no` : ''}{f.sin_respuesta ? ` · ${f.sin_respuesta} sin responder` : ''}</p>
        {f.eventos?.length > 0 && <p className="mt-0.5 text-[12px] font-semibold text-violet-700">🎉 Ya tienen: {f.eventos.join(', ')}</p>}
      </div>
    </li>
  )
}

function FechaDirecta({ cambiar, hoy, actual, trabajando, onFijar }) {
  const [abierto, setAbierto] = useState(false)
  const [f, setF] = useState(actual || '')
  if (cambiar && !abierto) return <button onClick={() => setAbierto(true)} className="mt-3 text-sm font-semibold text-[color:var(--sno-acento)]">Cambiar la fecha</button>
  const caja = (
    <div className="flex flex-wrap gap-2">
      <input type="date" min={hoy} value={f} onChange={e => setF(e.target.value)} aria-label="Fecha del evento" className={`${ui.campo} min-w-0 flex-1 basis-40`} />
      <button disabled={trabajando || !f || f === actual} onClick={() => onFijar(f)} className={ui.btn}><Check size={18} />Confirmar</button>
    </div>
  )
  if (cambiar) return <div className="mt-4">{caja}</div>
  return (
    <section className="rounded-3xl border border-[rgba(232,103,60,0.4)] bg-white p-5">
      <div className="flex items-start gap-3">
        <span className="text-2xl">📅</span>
        <div className="flex-1">
          <h2 className="text-lg font-bold">¿Ya tenés la fecha?</h2>
          <p className="mt-0.5 text-sm text-slate-500">Si ya está decidida, ponela directo y el plan queda confirmado. No hace falta que respondan disponibilidad ni que voten.</p>
        </div>
      </div>
      {abierto ? <div className="mt-4">{caja}</div>
        : <button onClick={() => setAbierto(true)} className={`${ui.btnSuave} mt-4 w-full`}><CalendarDays size={17} />Poner la fecha</button>}
    </section>
  )
}

function Votacion({ ev, d, n, trabajando, confirmarFecha, votar, cerrar, reabrir, volverADisponibilidad }) {
  const votos = Object.fromEntries(d.votos.map(v => [String(v.fecha).slice(0, 10), v.votos]))
  const total = d.votos.reduce((s, v) => s + v.votos, 0)
  const opciones = ev.opciones.map(o => String(o).slice(0, 10)).sort((a, b) => (votos[b] || 0) - (votos[a] || 0) || a.localeCompare(b))
  const max = Math.max(0, ...opciones.map(o => votos[o] || 0))
  const ganadoras = max > 0 ? opciones.filter(o => (votos[o] || 0) === max) : []
  const faltan = d.invitados.filter(i => !i.voto)
  const disp = Object.fromEntries(d.fechas.map(f => [f.fecha, f]))

  return (
    <section className={ui.tarjeta}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="flex flex-1 items-center gap-2 text-lg font-bold"><Vote size={20} className="text-sky-700" />{ev.ronda > 1 ? `Votación · ronda ${ev.ronda}` : 'Votación'}</h2>
        <span className="text-sm font-semibold text-slate-500">{total}/{n} votos</span>
      </div>
      <ul className="mt-4 space-y-2">
        {opciones.map(o => {
          const v = votos[o] || 0
          const gana = ganadoras.includes(o)
          return (
            <li key={o} className={`rounded-2xl border p-3 ${gana ? 'border-sky-300 bg-sky-50' : 'border-slate-100'}`}>
              <div className="flex items-center gap-2">
                {gana && <Trophy size={17} className="shrink-0 text-amber-500" />}
                <p className="flex-1 font-bold">{fechaLarga(o)}</p>
                <p className="text-lg font-bold">{v}</p>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-sky-500" style={{ width: `${total ? (v / total) * 100 : 0}%` }} /></div>
              <div className="mt-2 flex items-center justify-between gap-2">
                <p className="text-[12px] text-slate-500">{disp[o] ? `${disp[o].pueden}/${n} pueden` : ''}</p>
                <button disabled={trabajando} onClick={() => confirmarFecha(o)} className={ui.btnMini}><Check size={14} />Confirmar esta</button>
              </div>
            </li>
          )
        })}
      </ul>
      {faltan.length > 0 && <p className="mt-3 text-sm text-slate-600"><b>Faltan por votar:</b> {faltan.map(i => i.nombre.split(' ')[0]).join(', ')}</p>}
      {ganadoras.length > 1 && (
        <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-amber-900">
          <p className="font-bold">Hay empate entre {ganadoras.length} fechas</p>
          <p className="mt-1 text-sm">Decidí vos con «Confirmar esta» o abrí una segunda votación solo entre las empatadas.</p>
          <button disabled={trabajando} onClick={() => { if (window.confirm('Se abre una ronda nueva solo con las fechas empatadas; los votos actuales se reinician.')) votar(ganadoras) }} className={`${ui.btnSuave} mt-3`}><RotateCcw size={16} />Desempatar con nueva votación</button>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {ev.estado === 'votacion'
          ? <button disabled={trabajando} onClick={cerrar} className={ui.btnMini}><Lock size={14} />Cerrar votación</button>
          : <button disabled={trabajando} onClick={reabrir} className={ui.btnMini}><RotateCcw size={14} />Reabrir votación</button>}
        <button disabled={trabajando} onClick={volverADisponibilidad} className={ui.btnMini}>Volver a recoger fechas</button>
      </div>
    </section>
  )
}

function Invitados({ ev, invitados, recordar }) {
  const [copiado, setCopiado] = useState(null)
  const pendientes = invitados.filter(i => !i.respondio_en).length

  async function copiar(texto, clave) {
    try { await navigator.clipboard.writeText(texto); setCopiado(clave); setTimeout(() => setCopiado(null), 1500) }
    catch { toast.error('No se pudo copiar') }
  }

  return (
    <section className={ui.tarjeta}>
      <h2 className="text-lg font-bold">Invitados <span className="text-slate-400">({invitados.length})</span></h2>
      <p className="mt-1 text-[13px] text-slate-500">Cada quien tiene su enlace privado. {ev.estado === 'disponibilidad' && pendientes ? `${pendientes} todavía no responden.` : ''}</p>
      <ul className="mt-3 divide-y divide-slate-100">
        {invitados.map(i => {
          const url = enlacePersonal(i.token, ev.id)
          const msgs = mensajesPara(i, ev, url, recordar)
          return (
            <li key={i.persona_id} className="flex flex-wrap items-center gap-2 py-3">
              <div className="min-w-0 flex-1 basis-48">
                <p className="font-semibold">{i.nombre}{!i.activo && <span className="ml-2 text-[12px] text-slate-400">(inactivo)</span>}</p>
                <div className="mt-0.5 flex flex-wrap gap-1.5">
                  {i.respondio_en
                    ? <span className={`${'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold'} bg-emerald-100 text-emerald-800`}><Check size={11} strokeWidth={3} />{i.heredado ? 'Respondió (de otro evento)' : 'Respondió'}</span>
                    : diasPendientes(i)
                      ? <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">{diasPendientes(i) === 1 ? 'Le falta 1 día' : `Le faltan ${diasPendientes(i)} días`}</span>
                      : <span className="inline-flex items-center rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">Sin respuesta</span>}
                  {i.actualizado_en && <span className="text-[11px] text-slate-400">actualizó {hace(i.actualizado_en)}</span>}
                  {(ev.estado === 'votacion' || ev.estado === 'cerrada') && (i.voto
                    ? <span className="inline-flex items-center rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">Votó</span>
                    : <span className="inline-flex items-center rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">Falta voto</span>)}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {msgs.map(m => i.telefono
                  ? <a key={m.etiqueta} href={urlWhatsApp(i.telefono, m.texto)} target="_blank" rel="noreferrer" className={`${ui.btnMini} border-[#25D366]/40`}><MessageCircle size={14} className="text-[#25D366]" />{m.etiqueta}</a>
                  : <button key={m.etiqueta} onClick={() => copiar(m.texto, i.persona_id + m.etiqueta)} className={ui.btnMini}>{copiado === i.persona_id + m.etiqueta ? <Check size={14} /> : <Copy size={14} />}{m.etiqueta} (copiar)</button>)}
                <button onClick={() => copiar(url, i.persona_id)} className={ui.btnMini} title="Copiar enlace">{copiado === i.persona_id ? <Check size={14} /> : <Copy size={14} />}</button>
                <a href={url} target="_blank" rel="noreferrer" className={ui.btnMini} title="Abrir como esta persona"><ExternalLink size={14} /></a>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function Status({ ev, invitados }) {
  const votando = ev.estado === 'votacion' || ev.estado === 'cerrada'
  const listo = i => (votando ? i.voto : !!i.respondio_en)
  const si = invitados.filter(listo).sort((a, b) => String(b.actualizado_en || '').localeCompare(String(a.actualizado_en || '')))
  const no = invitados.filter(i => !listo(i))
  const texto = textoStatus(ev, invitados)
  async function copiar() {
    try { await navigator.clipboard.writeText(texto); toast.success('Status copiado') } catch { toast.error('No se pudo copiar') }
  }
  return (
    <section className={ui.tarjeta}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="flex-1 text-lg font-bold">Status · {si.length} de {invitados.length} {votando ? 'ya votaron' : 'ya actualizaron'}</h2>
        <button onClick={copiar} className={ui.btnMini}><Copy size={14} />Copiar</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" className={ui.btnMini}><MessageCircle size={14} className="text-[#25D366]" />Enviar al grupo</a>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-600" style={{ width: `${invitados.length ? (si.length / invitados.length) * 100 : 0}%` }} /></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <p className="text-sm font-bold text-emerald-700">✅ {votando ? 'Ya votaron' : 'Ya actualizaron'} ({si.length})</p>
          <ul className="mt-1.5 space-y-1">
            {si.map(i => <li key={i.persona_id} className="flex justify-between gap-2 text-sm"><span>{i.nombre}</span><span className="text-slate-400">{hace(votando ? i.actualizado_en : i.respondio_en)}</span></li>)}
            {!si.length && <li className="text-sm text-slate-400">Nadie todavía</li>}
          </ul>
        </div>
        <div>
          <p className="text-sm font-bold text-amber-700">⏳ Faltan ({no.length})</p>
          <ul className="mt-1.5 space-y-1">
            {no.map(i => <li key={i.persona_id} className="text-sm">{i.nombre}{!votando && diasPendientes(i) > 0 && <span className="text-amber-700"> · {diasPendientes(i) === 1 ? 'le falta 1 día' : `le faltan ${diasPendientes(i)} días`}</span>}</li>)}
            {!no.length && <li className="text-sm font-semibold text-emerald-700">¡Todos listos! 🎉</li>}
          </ul>
        </div>
      </div>
    </section>
  )
}

// Mensaje general para el grupo de WhatsApp: datos del evento, sin enlaces personales
function InvitacionGeneral({ ev }) {
  const [copiado, setCopiado] = useState(false)
  const texto = textoInvitacionGeneral(ev)
  async function copiar() {
    try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 1500) }
    catch { toast.error('No se pudo copiar') }
  }
  if (ev.estado === 'cancelado') return null
  return (
    <>
      <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" className={ui.btnMini}><MessageCircle size={14} className="text-[#25D366]" />Invitación al grupo</a>
      <button onClick={copiar} className={ui.btnMini} title="Copiar invitación">{copiado ? <Check size={14} /> : <Copy size={14} />}</button>
    </>
  )
}

// Foto del evento: la ven los invitados arriba de su enlace (si no hay, un degradado)
function FotoDelEvento({ ev, onCambio }) {
  const [subiendo, setSubiendo] = useState(false)
  async function elegir(e) {
    const f = e.target.files?.[0]; e.target.value = ''
    if (!f) return
    if (!f.type.startsWith('image/')) { toast.error('Elegí una imagen (JPG o PNG)'); return }
    setSubiendo(true)
    try { await subirFotoEvento(ev.id, f); onCambio?.(); toast.success('Foto lista: los invitados la ven en su enlace') }
    catch (err) { toast.error(/row-level|permission|403|unauthorized/i.test(String(err?.message)) ? 'Tu cuenta no puede subir fotos aquí' : 'No se pudo subir la foto. Intentá de nuevo.') }
    finally { setSubiendo(false) }
  }
  async function quitar() {
    if (!window.confirm('¿Quitar la foto del evento? Se verá un fondo de color.')) return
    try { await quitarFotoEvento(ev.id); onCambio?.(); toast.success('Foto quitada') } catch { toast.error('No se pudo quitar la foto') }
  }
  const boton = 'inline-flex h-10 items-center gap-1.5 rounded-full border border-white/25 bg-black/45 px-3.5 text-[13px] font-semibold text-white backdrop-blur'
  return (
    <span className="flex items-center gap-1.5">
      <label className={`${boton} cursor-pointer`}>
        {subiendo ? <Loader2 size={15} className="animate-spin" /> : <Camera size={15} />}{subiendo ? 'Subiendo…' : 'Foto'}
        <input id="foto-evento" type="file" accept="image/*" onChange={elegir} disabled={subiendo} className="sr-only" />
      </label>
      <button onClick={quitar} className={`${boton} px-2.5`} title="Quitar foto" aria-label="Quitar foto"><X size={15} /></button>
    </span>
  )
}

const ESTADO_HERO = { disponibilidad: 'Buscando la fecha', votacion: 'Votando la fecha', cerrada: 'Votación cerrada', confirmado: 'Fecha confirmada', cancelado: 'Cancelado' }

// Tarjetas de «Organizar el plan» para el organizador, con su resumen
function tarjetasAdmin(ev, d, calculo, r) {
  const n = d.invitados.length
  const { respondieron, todos } = calculo
  const votaron = d.invitados.filter(i => i.voto).length
  const t = [{ id: 'invitados', titulo: 'Invitados', estado: `${respondieron} de ${n} respondieron`, pendiente: ev.estado === 'disponibilidad' && respondieron < n }]
  const fecha = ev.estado === 'confirmado' ? [fechaCorta(ev.fecha_elegida), false]
    : ev.estado === 'votacion' ? [`${votaron} de ${n} votaron`, false]
    : ev.estado === 'cerrada' ? ['Elegí la fecha ganadora', true]
    : ev.estado === 'cancelado' ? ['Cancelado', false]
    : [todos.length ? `${todos.length} ${todos.length === 1 ? 'fecha' : 'fechas'} en que todos pueden` : 'Ver resultados', respondieron === n && n > 0]
  t.push({ id: 'fecha', titulo: 'Fecha y hora', estado: fecha[0], pendiente: fecha[1] })
  if (ev.estado === 'cancelado') return t

  const c = r.comida || {}
  const comida = c.menu?.estado === 'cerrada' ? c.menu.resultado : c.menu ? `Menú: ${c.menu.votaron} de ${n} votaron`
    : c.modo?.estado === 'cerrada' ? c.modo.resultado : c.modo ? `${c.modo.votaron} de ${n} votaron` : 'Sin decidir'
  t.push({ id: 'comida', titulo: '¿Qué comemos?', estado: comida, pendiente: !c.modo })

  const items = (r.encargos || []).filter(i => !esRifa(i))
  const faltan = items.filter(i => (i.cupos == null ? !i.responsables.length : i.responsables.length < i.cupos)).length
  t.push({ id: 'lleva', titulo: '¿Quién lleva qué?', estado: !items.length ? 'Armá la lista' : faltan ? `${faltan} ${faltan === 1 ? 'pendiente' : 'pendientes'}` : 'Todo cubierto ✓', pendiente: !items.length || faltan > 0 })

  const a = r.amigo
  const vistos = a ? a.participantes.filter(p => p.visto_en).length : 0
  t.push({ id: 'amigo', titulo: 'Amigo secreto', estado: !a ? 'Sin activar' : a.estado !== 'sorteado' ? 'Hacer el sorteo' : `${vistos} de ${a.participantes.length} ya vieron`, pendiente: !!a && a.estado !== 'sorteado' })

  const rifas = (r.encargos || []).filter(esRifa)
  const ultima = rifas[rifas.length - 1]
  const nombre = id => (d.invitados.find(i => i.persona_id === id)?.nombre || '').split(' ')[0]
  t.push({ id: 'rifa', titulo: rifas.length > 1 ? 'Rifas' : 'Rifa', estado: !rifas.length ? 'Sacar ganador' : ultima.responsables[0] ? `Ganó: ${nombre(ultima.responsables[0])}` : 'Sin ganador', pendiente: false })

  const nFotos = (r.fotos || []).length
  t.push({ id: 'album', titulo: 'Álbum del evento', estado: ev.fotos_max == null ? 'Abrir álbum de fotos' : `${nFotos} ${nFotos === 1 ? 'foto' : 'fotos'} · máx. ${ev.fotos_max} c/u`, pendiente: false })

  t.push({ id: 'juegos', titulo: '🎮 Juegos', estado: 'Bingo, marca, impostor, rápido, stop · ranking', pendiente: false })

  const total = (r.encargos || []).reduce((s, i) => s + Object.values(i.gastos || {}).reduce((x, g) => x + aCentavos(g), 0), 0)
  t.push({ id: 'cuenta', titulo: 'La cuenta', estado: total ? `${dinero(total)} en gastos` : 'Sin gastos todavía', pendiente: false })
  return t
}

// «Ver como invitado»: abre la vista real de un invitado en otra pestaña, con aviso de vista de prueba
function VerComoInvitado({ ev, invitados }) {
  const [abierto, setAbierto] = useState(false)
  const boton = 'inline-flex h-10 items-center gap-1.5 rounded-full border border-white/25 bg-black/45 px-3.5 text-[13px] font-semibold text-white backdrop-blur'
  return (
    <span className="relative">
      <button onClick={() => setAbierto(a => !a)} aria-expanded={abierto} className={boton}><Eye size={15} />Ver como invitado</button>
      {abierto && (
        <div className="fixed inset-x-4 top-28 z-30 mx-auto max-w-sm rounded-2xl border border-slate-200 bg-white p-2 shadow-2xl">
          <p className="px-2 pt-1 text-[15px] font-bold">¿Como quién querés verlo?</p>
          <p className="px-2 pb-1.5 pt-1 text-[12px] text-slate-500">Se abre su vista real. Si marcás, votás o descubrís algo, cuenta como si fuera esa persona: para mirar sin riesgo, abrila como vos.</p>
          <ul className="max-h-72 overflow-y-auto">
            {invitados.map(i => (
              <li key={i.persona_id}>
                <a href={`${enlacePersonal(i.token, ev.id)}&previa=1`} target="_blank" rel="noreferrer" onClick={() => setAbierto(false)}
                  className="flex items-center justify-between gap-2 rounded-xl px-2 py-2.5 text-sm font-semibold hover:bg-slate-50">
                  {i.nombre}<ExternalLink size={14} className="shrink-0 text-slate-400" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </span>
  )
}
