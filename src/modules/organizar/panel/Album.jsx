import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Images, Loader2, Trash2, Download, X } from 'lucide-react'
import { ui } from '../marca.jsx'
import { fotosDe, borrarFotoAlbum, urlAlbum, actualizarEvento, mensajeError } from '../servicio.js'
import { descargarZip } from '../guardarFotos.js'

const MAXIMOS = [1, 2, 3, 5, 10, 20]

// Álbum del evento: el organizador lo activa, elige cuántas fotos sube cada quien y puede borrar o descargar todas
export default function Album({ ev, invitados, alCambiar }) {
  const [fotos, setFotos] = useState(null)
  const [max, setMax] = useState(ev.fotos_max || 3)
  const [ocupado, setOcupado] = useState(false)
  const [abierta, setAbierta] = useState(null)
  const nombres = Object.fromEntries(invitados.map(i => [i.persona_id, i.nombre]))
  const activo = ev.fotos_max != null

  const recargar = useCallback(async () => {
    try { setFotos(await fotosDe(ev.id)) } catch (e) { toast.error(mensajeError(e)) }
  }, [ev.id])
  useEffect(() => { recargar() }, [recargar])

  async function guardarMax(v) {
    setOcupado(true)
    try { await actualizarEvento(ev.id, { fotos_max: v }); await alCambiar(); toast.success(v == null ? 'Álbum cerrado: ya no se pueden subir fotos' : `Álbum abierto: hasta ${v} ${v === 1 ? 'foto' : 'fotos'} por persona`) }
    catch (e) { toast.error(/fotos_max|column/i.test(String(e?.message)) ? 'Falta correr el SQL del álbum en Supabase' : mensajeError(e)) }
    finally { setOcupado(false) }
  }
  async function borrar(f) {
    if (!window.confirm('¿Borrar esta foto del álbum? Nadie la podrá ver.')) return
    try { await borrarFotoAlbum(f); setAbierta(null); await recargar() } catch (e) { toast.error(mensajeError(e)) }
  }
  async function zip() {
    setOcupado(true)
    try { await descargarZip(fotos.map(f => urlAlbum(f.ruta)), ev.titulo) } catch { toast.error('No se pudieron descargar las fotos') }
    finally { setOcupado(false) }
  }

  return (
    <div className="space-y-4">
      <section className={ui.tarjeta}>
        <h2 className="flex items-center gap-2 text-lg font-bold"><Images size={20} className="text-teal-700" />Álbum del evento</h2>
        <p className="mt-1 text-sm text-slate-500">Cada invitado toma sus fotos con la cámara de la app («Crea tu recuerdo») o las sube de su galería (sin límite); caen en este álbum, todos lo ven y pueden guardar las fotos en su teléfono.</p>
        <label htmlFor="album-max" className={`${ui.etiqueta} mt-4`}>Fotos por persona (tomas de la cámara)</label>
        <div className="mt-1.5 flex flex-wrap gap-2">
          <select id="album-max" value={max} onChange={e => setMax(Number(e.target.value))} className="h-12 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-[15px] font-semibold">
            {MAXIMOS.map(m => <option key={m} value={m}>{m} {m === 1 ? 'foto' : 'fotos'}</option>)}
          </select>
          <button disabled={ocupado || (activo && max === ev.fotos_max)} onClick={() => guardarMax(max)} className={ui.btn}>{ocupado && <Loader2 size={18} className="animate-spin" />}{activo ? 'Guardar' : 'Abrir álbum'}</button>
          {activo && <button disabled={ocupado} onClick={() => { if (window.confirm('¿Cerrar el álbum? Ya no se podrán subir fotos; las que hay se siguen viendo.')) guardarMax(null) }} className={ui.btnSuave}>Cerrar álbum</button>}
        </div>
        <p className="mt-2 text-[13px] font-semibold text-slate-500">{activo ? `Abierto: ${ev.fotos_max} ${ev.fotos_max === 1 ? 'toma' : 'tomas'} de cámara por persona; de la galería, sin límite.` : 'Cerrado: los invitados todavía no ven el álbum.'}</p>
      </section>

      <div className="flex items-center justify-between gap-2">
        <p className="text-[17px] font-bold">{fotos ? `${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}` : 'Cargando…'}</p>
        {fotos?.length > 0 && <button disabled={ocupado} onClick={zip} className={ui.btnMini}>{ocupado ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}Descargar todas (.zip)</button>}
      </div>
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {(fotos || []).map(f => (
          <button key={f.id} onClick={() => setAbierta(f)} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100">
            <img src={urlAlbum(f.ruta)} alt="" loading="lazy" className="h-full w-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4 text-left text-[11px] font-semibold text-white">{(nombres[f.persona_id] || '').split(' ')[0]}</span>
          </button>
        ))}
      </div>

      {abierta && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95" role="dialog" aria-label="Foto">
          <div className="flex items-center justify-between gap-2 p-3" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}>
            <p className="text-sm font-semibold text-white">Foto de {nombres[abierta.persona_id] || 'alguien'}</p>
            <button onClick={() => setAbierta(null)} className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white" aria-label="Cerrar"><X size={20} /></button>
          </div>
          <img src={urlAlbum(abierta.ruta)} alt="" className="min-h-0 flex-1 object-contain" />
          <div className="flex justify-end p-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
            <button onClick={() => borrar(abierta)} className="inline-flex h-12 items-center gap-2 rounded-full border border-white/30 px-5 font-semibold text-white"><Trash2 size={18} />Borrar foto</button>
          </div>
        </div>
      )}
    </div>
  )
}
