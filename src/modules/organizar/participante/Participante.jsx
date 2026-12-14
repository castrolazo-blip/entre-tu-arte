import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarDays, ListChecks, Loader2 } from 'lucide-react'
import { Marca, ui, useTituloApp, AvisoVersionNueva } from '../marca.jsx'
import { FondoFoto } from '../FotoEvento.jsx'
import { agenda, mensajeError } from '../servicio.js'
import { periodo, diasTexto, horario, fechaLarga } from '../fechas.js'
import EventoParticipante from './EventoParticipante.jsx'
import MiCalendario from './MiCalendario.jsx'
import ListaDeseos from './ListaDeseos.jsx'
import { esRifa } from '../rifas.js'
import AccesoDirecto from '../AccesoDirecto.jsx'

const CLAVE = 'sno_enlace'

// Vista del participante: entra con su enlace privado (?c=…), sin cuenta ni contraseña.
export default function Participante() {
  const [params, setParams] = useSearchParams()
  const token = params.get('c') || leerGuardado()
  const eventoId = params.get('e')
  const pestana = params.get('v') === 'calendario' ? 'calendario' : 'eventos'
  const seccion = params.get('p')
  const previa = params.get('previa') === '1'
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  useTituloApp(datos?.nombre ? `Hola, ${datos.nombre.split(' ')[0]}` : 'Mi calendario')

  const recargar = useCallback(async () => {
    if (!token) return
    try {
      const d = await agenda(token)
      setDatos(d); setError('')
      // En vista de prueba (organizador mirando como otro) no se recuerda el enlace en este teléfono
      if (d.estado === 'ok' && !previa) { try { localStorage.setItem(CLAVE, token) } catch { /* sin almacenamiento */ } }
      else { try { if (localStorage.getItem(CLAVE) === token) localStorage.removeItem(CLAVE) } catch { /* */ } }
    } catch (e) { setError(mensajeError(e)) }
  }, [token, previa])

  // También al abrir un evento o volver a la lista, para ver siempre el estado actual
  useEffect(() => { recargar() }, [recargar, eventoId])
  // Al volver a la pestaña se actualiza (por si el organizador abrió la votación o confirmó)
  useEffect(() => {
    const alVolver = () => { if (document.visibilityState === 'visible') recargar() }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [recargar])

  // El enlace privado siempre en la dirección: así el acceso directo del teléfono lo guarda
  useEffect(() => {
    if (token && !params.get('c') && !previa) { const p = new URLSearchParams(params); p.set('c', token); setParams(p, { replace: true }) }
  }, [token, params, previa, setParams])

  const ir = (cambios) => {
    const p = new URLSearchParams(params)
    if (!p.get('c') && token) p.set('c', token)
    for (const [k, v] of Object.entries(cambios)) { if (v == null) p.delete(k); else p.set(k, v) }
    setParams(p)
    window.scrollTo({ top: 0 })
  }
  const cambiarBloqueos = useCallback(fn => setDatos(d => ({ ...d, bloqueos: fn(d.bloqueos) })), [])

  if (!token) return <Aviso titulo="Necesitás tu enlace privado" texto="Abrí el enlace que te envió el organizador por WhatsApp. Si no lo tenés, pedíselo." />
  if (error && !datos) return <Aviso titulo="No pudimos cargar tu calendario" texto={error} reintentar={recargar} />
  if (!datos) return <div className={`${ui.fondo} grid place-items-center`}><Loader2 className="animate-spin text-[color:var(--sno-acento)]" size={30} /></div>
  if (datos.estado !== 'ok') return <Aviso titulo="Este enlace ya no es válido" texto="Puede que el organizador lo haya cambiado. Pedile tu enlace nuevo por WhatsApp." />

  const evento = eventoId && datos.eventos.find(e => e.id === eventoId)
  const hayAmigo = datos.eventos.some(e => e.amigo)

  return (
    <div className={ui.fondo}>
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-[#0e0e0e]/90 backdrop-blur" style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}>
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
          <button onClick={() => ir({ e: null, v: null, p: null })} aria-label="Mis planes"><Marca chica /></button>
          <span className="grid h-11 w-11 place-items-center rounded-full border border-slate-200 text-[15px] font-bold" title={datos.nombre}>{datos.nombre.split(' ').slice(0, 2).map(x => x[0]).join('').toUpperCase()}</span>
        </div>
      </header>

      {previa && (
        <div className="sticky z-10 bg-[color:var(--sno-acento)] px-4 py-2 text-center text-[13px] font-bold text-[#160a05]" style={{ top: 'calc(env(safe-area-inset-top, 0px) + 68px)' }}>
          👁 Vista de prueba: así lo ve {datos.nombre.split(' ')[0]}. Lo que toques cuenta como si fuera {datos.nombre.split(' ')[0]}.
        </div>
      )}
      <main className="mx-auto max-w-xl px-4 pb-16">
        {eventoId && !evento ? (
          <div className={`${ui.tarjeta} mt-6`}>
            <p className="font-semibold">Este evento ya no está disponible.</p>
            <button onClick={() => ir({ e: null, p: null })} className={`${ui.btnSuave} mt-4`}>Ver mis planes</button>
          </div>
        ) : evento ? (
          <div className={seccion ? 'pt-5' : ''}>
            <EventoParticipante ev={evento} token={token} bloqueos={datos.bloqueos} hoy={datos.hoy} deseo={datos.deseo} otros={datos.eventos}
              onBloqueos={cambiarBloqueos} recargar={recargar} volver={() => ir({ e: null, p: null })}
              seccion={seccion} abrir={p => ir({ p })} misPlanes={datos.eventos.length} irCalendario={() => ir({ e: null, p: null, v: 'calendario' })} />
          </div>
        ) : (
          <>
            <h1 className="pt-7 text-[34px] font-bold leading-none tracking-[-0.035em]">Hola, {datos.nombre.split(' ')[0]}</h1>
            <p className="mt-2 text-slate-500">Marcá solo cuándo <b className="text-slate-700">no</b> podés. Nosotros hacemos el resto.</p>
            {!previa && <div className="mt-5"><AccesoDirecto clave="mi" id="/organizar/mi" ruta={`/organizar/mi?c=${encodeURIComponent(token)}`} texto="Guardá tu enlace en la pantalla de inicio y entrá como a una app, sin buscarlo en WhatsApp." /></div>}
            <div className="mb-5 mt-6 grid grid-cols-2 gap-1 rounded-2xl border border-slate-200 bg-white p-1">
              {[['eventos', `Mis planes (${datos.eventos.length})`, ListChecks], ['calendario', 'Mi calendario', CalendarDays]].map(([k, t, Icono]) => (
                <button key={k} onClick={() => ir({ v: k === 'eventos' ? null : k })}
                  className={`flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold transition ${pestana === k ? 'bg-[color:var(--sno-acento)] text-[#160a05]' : 'text-slate-500'}`}>
                  <Icono size={17} />{t}
                </button>
              ))}
            </div>
            {pestana === 'calendario'
              ? <MiCalendario token={token} bloqueos={datos.bloqueos} eventos={datos.eventos} hoy={datos.hoy} onBloqueos={cambiarBloqueos} />
              : <>
                  <ListaEventos eventos={datos.eventos} abrir={id => ir({ e: id, p: null })} />
                  {hayAmigo && <div className="mt-4"><ListaDeseos token={token} deseo={datos.deseo} recargar={recargar} /></div>}
                </>}
          </>
        )}
      </main>
      <AvisoVersionNueva />
    </div>
  )
}

function leerGuardado() { try { return localStorage.getItem(CLAVE) } catch { return null } }

function pendiente(e) {
  if (e.estado === 'disponibilidad') return e.respondio ? { t: 'Ya marcaste tus fechas ✓', c: 'text-emerald-700' } : { t: 'Marcá los días que no podés', c: 'text-amber-700' }
  if (e.estado === 'votacion') return e.mi_voto ? { t: `Votaste: ${fechaLarga(e.mi_voto)}`, c: 'text-emerald-700' } : { t: '¡Falta tu voto!', c: 'text-sky-700' }
  if (e.estado === 'cerrada') return { t: 'Esperando la confirmación', c: 'text-violet-700' }
  if (e.estado === 'confirmado') return { t: `📅 ${fechaLarga(e.fecha_elegida)}`, c: 'text-emerald-700' }
  return { t: '', c: '' }
}

const ESTADO_CORTO = { disponibilidad: 'Buscando la fecha', votacion: 'Votando la fecha', cerrada: 'Votación cerrada', confirmado: 'Fecha confirmada' }

function ListaEventos({ eventos, abrir }) {
  if (!eventos.length) {
    return (
      <div className={`${ui.tarjeta} text-center`}>
        <p className="text-lg font-bold">Todavía no tenés planes</p>
        <p className="mt-1 text-sm text-slate-500">Cuando el organizador te invite, aparecerán aquí. Mientras tanto podés ir marcando en «Mi calendario» los días que ya sabés que no podés.</p>
      </div>
    )
  }
  return (
    <div className="space-y-3">
      {eventos.map(e => {
        const p = pendiente(e)
        const rifaGanada = (e.encargos || []).some(i => esRifa(i) && i.responsables.some(r => r.yo))
        return (
          <button key={e.id} onClick={() => abrir(e.id)} className="relative block w-full overflow-hidden rounded-3xl text-left">
            <FondoFoto eventoId={e.id} />
            <div className="relative flex min-h-[190px] flex-col justify-end p-5">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/85"><span className="h-2 w-2 rounded-full bg-[color:var(--sno-acento)]" />{ESTADO_CORTO[e.estado] || ''}</p>
              <p className="mt-2 text-[26px] font-bold leading-[1.02] tracking-[-0.03em] text-white">{e.titulo}</p>
              <p className="mt-2 text-[14px] text-white/80">{e.estado === 'confirmado' ? fechaLarga(e.fecha_elegida) : `${periodo(e.desde, e.hasta)} · ${diasTexto(e.dias)}`} · {horario(e)}</p>
              {(rifaGanada || e.estado !== 'confirmado') && <p className="mt-2 text-sm font-bold text-[color:var(--sno-acento-2)]">{rifaGanada ? '🏆 ¡Sos el ganador de una rifa!' : p.t}</p>}
            </div>
          </button>
        )
      })}
    </div>
  )
}

function Aviso({ titulo, texto, reintentar }) {
  useTituloApp('Mi calendario')
  return (
    <div className={`${ui.fondo} grid place-items-center p-5`}>
      <div className={`${ui.tarjeta} w-full max-w-sm p-8 text-center`}>
        <div className="flex justify-center"><Marca /></div>
        <h1 className="mt-6 text-xl font-bold">{titulo}</h1>
        <p className="mt-2 text-slate-600">{texto}</p>
        {reintentar && <button onClick={reintentar} className={`${ui.btn} mt-6 w-full`}>Intentar de nuevo</button>}
      </div>
    </div>
  )
}

