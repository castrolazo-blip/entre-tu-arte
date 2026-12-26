import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Images, Loader2, Trash2, Download, Check, HardDrive } from 'lucide-react'
import { ui } from '../marca.jsx'
import { fotosDe, borrarFotoAlbum, borrarFotosAlbum, espacioAlbum, borrarArchivosSueltos, urlAlbum, actualizarEvento, mensajeError } from '../servicio.js'
import { descargarZip } from '../guardarFotos.js'
import VisorFotos from '../VisorFotos.jsx'

const MAXIMOS = [1, 2, 3, 5, 10, 20]
const mb = b => `${(b / 1048576).toLocaleString('es', { maximumFractionDigits: 1 })} MB`

// Álbum del evento: el organizador lo activa, elige cuántas fotos sube cada quien y puede borrar o descargar todas
export default function Album({ ev, invitados, alCambiar }) {
  const [fotos, setFotos] = useState(null)
  const [max, setMax] = useState(ev.fotos_max || 3)
  const [ocupado, setOcupado] = useState(false)
  const [abierta, setAbierta] = useState(null)
  const nombres = Object.fromEntries(invitados.map(i => [i.persona_id, i.nombre]))
  const activo = ev.fotos_max != null

  const [espacio, setEspacio] = useState(null)   // { bytes, sueltas: [rutas] } (si falta el SQL, no se muestra)
  const [elegidas, setElegidas] = useState(null) // null = modo normal; Set de ids = eligiendo fotos para borrar
  const recargar = useCallback(async () => {
    try { setFotos(await fotosDe(ev.id)) } catch (e) { toast.error(mensajeError(e)) }
    try { setEspacio(await espacioAlbum(ev.id)) } catch { setEspacio(null) }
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
  function tocar(f) {
    if (!elegidas) return setAbierta(f)
    const n = new Set(elegidas); n.has(f.id) ? n.delete(f.id) : n.add(f.id); setElegidas(n)
  }
  async function borrarElegidas(lista = fotos.filter(f => elegidas.has(f.id))) {
    const todas = lista.length === fotos.length
    if (!window.confirm(`¿Borrar ${todas ? 'TODAS las fotos' : lista.length === 1 ? '1 foto' : `${lista.length} fotos`} del álbum? Se borran para siempre y nadie las podrá ver.${todas ? ' Si querés guardarlas, primero tocá «Descargar todas (.zip)».' : ''}`)) return
    setOcupado(true)
    try {
      await borrarFotosAlbum(lista)
      if (todas && espacio?.sueltas?.length) await borrarArchivosSueltos(espacio.sueltas).catch(() => {})
      toast.success(lista.length === 1 ? 'Foto borrada' : `${lista.length} fotos borradas`); setElegidas(null); await recargar()
    } catch (e) { toast.error(mensajeError(e)); await recargar() }
    finally { setOcupado(false) }
  }
  async function limpiarSueltas() {
    setOcupado(true)
    try { await borrarArchivosSueltos(espacio.sueltas); toast.success('Espacio liberado'); await recargar() }
    catch (e) { toast.error(mensajeError(e)) }
    finally { setOcupado(false) }
  }
  async function zip(lista = fotos) {
    setOcupado(true)
    try { await descargarZip(lista.map(f => urlAlbum(f.ruta)), ev.titulo) } catch { toast.error('No se pudieron descargar las fotos') }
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
        <p className="shrink-0 whitespace-nowrap text-[17px] font-bold">{fotos ? `${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}` : 'Cargando…'}</p>
        {fotos?.length > 0 && !elegidas && (
          <div className="flex flex-wrap justify-end gap-2">
            <button disabled={ocupado} onClick={() => zip()} className={ui.btnMini}>{ocupado ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}Descargar todas (.zip)</button>
            <button disabled={ocupado} onClick={() => setElegidas(new Set())} className={ui.btnMini}><Trash2 size={14} />Elegir fotos</button>
            <button disabled={ocupado} onClick={() => borrarElegidas(fotos)} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-rose-600 px-3.5 text-[13px] font-bold text-white disabled:opacity-50"><Trash2 size={14} />Eliminar todas</button>
          </div>
        )}
      </div>
      {espacio && (espacio.bytes > 0 || espacio.sueltas.length > 0) && (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-500">
          <HardDrive size={14} />Ocupan {mb(espacio.bytes)}
          {espacio.sueltas.length > 0 && <>· {espacio.sueltas.length === 1 ? '1 archivo suelto' : `${espacio.sueltas.length} archivos sueltos`} (fotos que ya no están en el álbum)
            <button disabled={ocupado} onClick={limpiarSueltas} className="font-bold text-teal-700 underline">Liberar espacio</button></>}
        </p>
      )}
      {elegidas && (
        <div className="sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-lg">
          <p className="flex-1 pl-1 text-sm font-bold">{elegidas.size ? `${elegidas.size} ${elegidas.size === 1 ? 'elegida' : 'elegidas'}` : 'Tocá las fotos para descargar o borrar'}</p>
          <button onClick={() => setElegidas(elegidas.size === fotos.length ? new Set() : new Set(fotos.map(f => f.id)))} className={ui.btnMini}>{elegidas.size === fotos.length ? 'Ninguna' : 'Elegir todas'}</button>
          <button disabled={!elegidas.size || ocupado} onClick={() => zip(fotos.filter(f => elegidas.has(f.id)))} className={ui.btnMini}><Download size={14} />Descargar{elegidas.size ? ` ${elegidas.size}` : ''}</button>
          <button disabled={!elegidas.size || ocupado} onClick={() => borrarElegidas()} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-rose-600 px-3.5 text-sm font-bold text-white disabled:opacity-40">{ocupado ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}Borrar{elegidas.size ? ` ${elegidas.size}` : ''}</button>
          <button onClick={() => setElegidas(null)} className={ui.btnMini}>Cancelar</button>
        </div>
      )}
      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
        {(fotos || []).map(f => (
          <button key={f.id} onClick={() => tocar(f)} aria-pressed={elegidas ? elegidas.has(f.id) : undefined} className={`relative aspect-square overflow-hidden rounded-xl bg-slate-100 ${elegidas?.has(f.id) ? 'ring-4 ring-rose-500' : ''}`}>
            <img src={urlAlbum(f.ruta)} alt="" loading="lazy" className={`h-full w-full object-cover ${elegidas && !elegidas.has(f.id) ? 'opacity-60' : ''}`} />
            {elegidas && <span className={`absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full border-2 border-white ${elegidas.has(f.id) ? 'bg-rose-600 text-white' : 'bg-black/40'}`}>{elegidas.has(f.id) && <Check size={16} strokeWidth={3} />}</span>}
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4 text-left text-[11px] font-semibold text-white">{(nombres[f.persona_id] || '').split(' ')[0]}</span>
          </button>
        ))}
      </div>

      {abierta && (
        <VisorFotos fotos={fotos} actual={abierta} onCambio={setAbierta} cerrar={() => setAbierta(null)} titulo={`Foto de ${nombres[abierta.persona_id] || 'alguien'}`}>
          <div className="flex justify-end p-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
            <button onClick={() => borrar(abierta)} className="inline-flex h-12 items-center gap-2 rounded-full border border-white/30 px-5 font-semibold text-white"><Trash2 size={18} />Borrar foto</button>
          </div>
        </VisorFotos>
      )}
    </div>
  )
}
