import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Plus, Loader2, Copy, MessageCircle, RefreshCw } from 'lucide-react'
import { ui } from '../marca.jsx'
import { FondoFoto } from '../FotoEvento.jsx'
import AccesoDirecto from '../AccesoDirecto.jsx'

const ESTADO_CORTO = { disponibilidad: 'Buscando la fecha', votacion: 'Votando la fecha', cerrada: 'Votación cerrada', confirmado: 'Fecha confirmada', cancelado: 'Cancelado' }
import { listarEventos, mensajeError } from '../servicio.js'
import { periodo, diasTexto, horario, fechaLarga, hoyTexto, hace } from '../fechas.js'
import { textoStatusGeneral } from '../whatsapp.js'

export default function Eventos() {
  const [eventos, setEventos] = useState(null)
  const [error, setError] = useState('')
  const [ver, setVer] = useState('activos')

  const [actualizado, setActualizado] = useState(null)
  const cargar = () => listarEventos().then(l => { setEventos(l); setActualizado(new Date()) }).catch(e => setError(mensajeError(e)))
  // Status en vivo: se actualiza cada minuto y al volver a la pantalla
  useEffect(() => {
    cargar()
    const reloj = setInterval(() => { if (document.visibilityState === 'visible') cargar() }, 60000)
    const alVolver = () => { if (document.visibilityState === 'visible') cargar() }
    document.addEventListener('visibilitychange', alVolver)
    return () => { clearInterval(reloj); document.removeEventListener('visibilitychange', alVolver) }
  }, [])

  const hoy = hoyTexto()
  const terminado = e => e.estado === 'cancelado' || (e.estado === 'confirmado' && e.fecha_elegida < hoy) || (e.estado === 'disponibilidad' && e.hasta < hoy)
  const lista = (eventos || []).filter(e => (ver === 'activos' ? !terminado(e) : terminado(e)))

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[34px] font-bold leading-none tracking-[-0.035em]">Mis planes</h1>
          <p className="mt-2 text-slate-500">Cada plan tiene sus invitados, fecha, comida, cuenta y sorpresas.</p>
        </div>
        <Link to="/organizar/panel/evento/nuevo" className="inline-flex h-12 items-center gap-2 rounded-2xl bg-[color:var(--sno-acento)] px-5 font-bold text-[#160a05]"><Plus size={19} />Nuevo plan</Link>
      </div>

      <div className="mt-5"><AccesoDirecto clave="panel" id="/organizar/panel" ruta="/organizar/panel" texto="Dejá el panel en la pantalla de inicio de tu teléfono. La primera vez que lo abrás desde ahí, iniciás sesión de nuevo." /></div>

      {eventos && ver === 'activos' && lista.length > 0 && <StatusGeneral eventos={lista} actualizado={actualizado} recargar={cargar} />}

      <div className="mt-5 flex gap-2">
        {[['activos', 'Activos'], ['terminados', 'Terminados']].map(([k, t]) => (
          <button key={k} onClick={() => setVer(k)} className={`h-10 rounded-xl px-4 text-sm font-bold ${ver === k ? 'bg-[color:var(--sno-acento)] text-[#160a05]' : 'border border-slate-200 bg-white text-slate-500'}`}>{t}</button>
        ))}
      </div>

      {error && <p className="mt-6 rounded-2xl bg-rose-50 p-4 text-rose-800">{error}</p>}
      {!eventos && !error && <div className="mt-10 flex justify-center"><Loader2 className="animate-spin text-[color:var(--sno-acento)]" /></div>}
      {eventos && !lista.length && (
        <div className={`${ui.tarjeta} mt-5 text-center`}>
          <p className="text-lg font-bold">{ver === 'activos' ? 'No hay eventos activos' : 'Nada por aquí'}</p>
          {ver === 'activos' && <p className="mt-1 text-slate-500">Creá el primero: nombre, período, días, horario e invitados.</p>}
        </div>
      )}

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {lista.map(e => {
          const pct = e.invitados ? Math.round((e.respondieron / e.invitados) * 100) : 0
          return (
            <Link key={e.id} to={`/organizar/panel/evento/${e.id}`} className="relative block overflow-hidden rounded-3xl">
              <FondoFoto eventoId={e.id} />
              <div className="relative flex min-h-[230px] flex-col justify-end p-5">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/85"><span className="h-2 w-2 rounded-full bg-[color:var(--sno-acento)]" />{ESTADO_CORTO[e.estado] || ''}</p>
                <p className="mt-2 text-[26px] font-bold leading-[1.02] tracking-[-0.03em] text-white">{e.titulo}</p>
                <p className="mt-2 text-[14px] text-white/80">
                  {e.estado === 'confirmado' ? `${fechaLarga(e.fecha_elegida)} · ${horario(e)}` : `${periodo(e.desde, e.hasta)} · ${diasTexto(e.dias)} · ${horario(e)}`}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20"><div className="h-full rounded-full bg-[color:var(--sno-acento)]" style={{ width: `${pct}%` }} /></div>
                  <span className="text-[12px] font-bold text-white">{e.respondieron} de {e.invitados} respondieron</span>
                </div>
                {e.estado === 'votacion' && <p className="mt-1 text-[12px] font-bold text-white/85">{e.votaron} de {e.invitados} votaron</p>}
                <Faltan e={e} />
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

// Quién falta en cada evento (por responder o por votar) y cuándo fue la última respuesta
function Faltan({ e }) {
  const votando = e.estado === 'votacion' || e.estado === 'cerrada'
  if (e.estado !== 'disponibilidad' && !votando) return null
  const faltan = (votando ? e.sin_voto : e.pendientes) || []
  return (
    <div className="mt-2 text-[12px]">
      {faltan.length
        ? <p className="font-semibold text-[color:var(--sno-acento-2)]">⏳ Faltan: {faltan.map(n => n.split(' ')[0]).join(', ')}</p>
        : <p className="font-semibold text-[#4ade80]">✅ {votando ? 'Ya votaron todos' : 'Ya respondieron todos'}</p>}
      {!votando && e.ultima_respuesta && <p className="text-white/60">Última respuesta {hace(e.ultima_respuesta)}</p>}
    </div>
  )
}

function StatusGeneral({ eventos, actualizado, recargar }) {
  const abiertos = eventos.filter(e => e.estado !== 'cancelado')
  const pendientes = abiertos.reduce((s, e) => s + ((e.estado === 'votacion' ? e.sin_voto : e.estado === 'disponibilidad' ? e.pendientes : []) || []).length, 0)
  const texto = textoStatusGeneral(abiertos)
  async function copiar() {
    try { await navigator.clipboard.writeText(texto); toast.success('Status copiado') } catch { toast.error('No se pudo copiar') }
  }
  return (
    <div className={`${ui.tarjeta} mt-5`}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <p className="font-bold">Status de hoy</p>
          <p className="text-sm text-slate-500">{pendientes ? `${pendientes} ${pendientes === 1 ? 'respuesta pendiente' : 'respuestas pendientes'} en ${abiertos.length} ${abiertos.length === 1 ? 'evento' : 'eventos'}` : 'Nadie tiene pendientes 🎉'}{actualizado && ` · actualizado ${actualizado.toLocaleTimeString('es-SV', { hour: 'numeric', minute: '2-digit' })}`}</p>
        </div>
        <button onClick={recargar} className={ui.btnMini} title="Actualizar"><RefreshCw size={14} /></button>
        <button onClick={copiar} className={ui.btnMini}><Copy size={14} />Copiar status</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" className={ui.btnMini}><MessageCircle size={14} className="text-[#25D366]" />WhatsApp</a>
      </div>
    </div>
  )
}
