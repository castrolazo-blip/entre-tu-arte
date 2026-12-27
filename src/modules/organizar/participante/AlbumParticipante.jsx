import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Camera, Loader2, Download, Trash2, ImagePlus, Check, CheckSquare } from 'lucide-react'
import { ui } from '../marca.jsx'
import { subirFotoAlbum, quitarMiFoto, urlAlbum, mensajeError, esDeGaleria } from '../servicio.js'
import { guardarEnTelefono } from '../guardarFotos.js'
import Camara from './Camara.jsx'
import VisorFotos from '../VisorFotos.jsx'

// Álbum compartido del evento: cada quien tiene N tomas con la cámara de la app; todos las ven y las pueden guardar
export default function AlbumParticipante({ ev, token, recargar }) {
    const [abierta, setAbierta] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const fotos = ev.fotos || []
  const mias = fotos.filter(f => f.mia && !esDeGaleria(f.ruta)).length   // solo las tomas cuentan para el límite
  const quedan = Math.max(0, (ev.fotos_max || 0) - mias)

  const [camara, setCamara] = useState(false)
  // Cada toma se sube sola al álbum; si falla, avisa y no cuenta
  async function alTomar(blob) {
    try { await subirFotoAlbum(token, ev.id, blob); recargar() }
    catch (err) { toast.error(mensajeError(err)); throw err }
  }

  // Subir fotos que ya están en el teléfono (galería): sin límite, no gastan tomas de la cámara
  const elegir = useRef(null)
  const [subiendo, setSubiendo] = useState(null) // { hecho, total }
  async function alElegir(e) {
    const archivos = [...(e.target.files || [])].filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name))
    e.target.value = ''
    if (!archivos.length) return
    const van = archivos
    let ok = 0
    setSubiendo({ hecho: 0, total: van.length })
    for (const f of van) {
      try { await subirFotoAlbum(token, ev.id, f, true); ok++ }
      catch (err) { toast.error(`No se pudo subir «${f.name}»: ${mensajeError(err)}`) }
      setSubiendo({ hecho: ok, total: van.length })
    }
    setSubiendo(null)
    if (ok) toast.success(ok === 1 ? 'Foto subida al álbum' : `${ok} fotos subidas al álbum`)
    recargar()
  }

  async function guardar(urls) {
    setGuardando(true)
    try {
      const r = await guardarEnTelefono(urls, ev.titulo)
      if (r === 'descargado') toast.success('Descargadas en tu dispositivo')
      return r !== 'cancelado'
    } catch { toast.error('No se pudieron guardar las fotos'); return false }
    finally { setGuardando(false) }
  }

  // Elegir varias fotos para guardarlas juntas en el teléfono
  const [elegidas, setElegidas] = useState(null) // null = modo normal; Set de ids = eligiendo
  const alternar = f => { const n = new Set(elegidas); n.has(f.id) ? n.delete(f.id) : n.add(f.id); setElegidas(n) }
  async function guardarElegidas() {
    const ok = await guardar(fotos.filter(f => elegidas.has(f.id)).map(f => urlAlbum(f.ruta)))
    if (ok) setElegidas(null)
  }

  // Confirmación dentro de la app (sin ventanas del navegador, que algunos teléfonos no muestran):
  // primer toque → «¿Borrar?», segundo toque → borra; a los 4 s vuelve a su estado normal
  const [confirmando, setConfirmando] = useState(null)
  const [borrando, setBorrando] = useState(null)
  useEffect(() => { if (!confirmando) return; const t = setTimeout(() => setConfirmando(null), 4000); return () => clearTimeout(t) }, [confirmando])
  function tocarBorrar(f) {
    if (borrando) return
    if (confirmando === f.id) { setConfirmando(null); quitar(f) } else setConfirmando(f.id)
  }

  async function quitar(f) {
    setBorrando(f.id)
    try { await quitarMiFoto(token, f.id); setAbierta(null); toast.success(esDeGaleria(f.ruta) ? 'Foto borrada' : 'Foto borrada: te queda una toma más'); await recargar() } catch (e) { toast.error(mensajeError(e)) }
    finally { setBorrando(null) }
  }

  return (
    <div className="space-y-4">
      <div className={ui.tarjeta}>
        <p className="text-[15px] text-slate-500">Cada quien tiene <b className="text-slate-700">{ev.fotos_max} {ev.fotos_max === 1 ? 'toma' : 'tomas'}</b> con la cámara para el álbum de todos. De tu galería podés subir <b className="text-slate-700">todas las que quieras</b>.</p>
        <button onClick={() => setCamara(true)} disabled={!quedan} className={`${ui.btn} mt-4 h-14 w-full text-base`}>
          <Camera size={19} />{quedan ? `Crea tu recuerdo (te ${quedan === 1 ? 'queda 1 toma' : `quedan ${quedan} tomas`})` : 'Ya usaste tus tomas de la cámara'}
        </button>
        {(
          <button onClick={() => elegir.current?.click()} disabled={!!subiendo} className={`${ui.btnSuave} mt-2 h-12 w-full`}>
            {subiendo ? <><Loader2 size={18} className="animate-spin" />Subiendo {subiendo.hecho + 1 > subiendo.total ? subiendo.total : subiendo.hecho + 1} de {subiendo.total}…</> : <><ImagePlus size={18} />Subir de tu galería</>}
          </button>
        )}
        <input ref={elegir} type="file" accept="image/*" multiple hidden onChange={alElegir} />
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-[17px] font-bold">{fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'}</p>
        {fotos.length > 0 && !elegidas && (
          <div className="flex flex-wrap justify-end gap-2">
            <button onClick={() => setElegidas(new Set())} className={ui.btnMini}><CheckSquare size={14} />Elegir fotos</button>
            <button disabled={guardando} onClick={() => guardar(fotos.map(f => urlAlbum(f.ruta)))} className={ui.btnMini}>{guardando ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}Guardar todas</button>
          </div>
        )}
      </div>
      {elegidas && (
        <div className="sticky top-2 z-10 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-lg">
          <p className="flex-1 pl-1 text-sm font-bold">{elegidas.size ? `${elegidas.size} ${elegidas.size === 1 ? 'elegida' : 'elegidas'}` : 'Tocá las fotos que querés guardar'}</p>
          <button onClick={() => setElegidas(elegidas.size === fotos.length ? new Set() : new Set(fotos.map(f => f.id)))} className={ui.btnMini}>{elegidas.size === fotos.length ? 'Ninguna' : 'Elegir todas'}</button>
          <button disabled={!elegidas.size || guardando} onClick={guardarElegidas} className={`${ui.btn} h-9 px-3.5 text-sm`}>{guardando ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}Guardar{elegidas.size ? ` ${elegidas.size}` : ''}</button>
          <button onClick={() => setElegidas(null)} className={ui.btnMini}>Cancelar</button>
        </div>
      )}
      {!fotos.length && <p className="text-sm text-slate-500">Todavía no hay fotos. ¡Tomá la primera! 📸</p>}
      <div className="grid grid-cols-3 gap-1.5">
        {fotos.map(f => (
          <div key={f.id} className={`relative aspect-square overflow-hidden rounded-xl bg-slate-100 ${elegidas?.has(f.id) ? 'ring-4 ring-teal-500' : ''}`}>
            <button onClick={() => (elegidas ? alternar(f) : setAbierta(f))} aria-pressed={elegidas ? elegidas.has(f.id) : undefined} className="block h-full w-full" aria-label={elegidas ? `Elegir foto de ${f.mia ? 'vos' : f.de}` : `Ver foto de ${f.mia ? 'vos' : f.de}`}>
              <img src={urlAlbum(f.ruta)} alt={`Foto de ${f.de}`} loading="lazy" className={`h-full w-full object-cover ${elegidas && !elegidas.has(f.id) ? 'opacity-60' : ''}`} />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4 text-left text-[11px] font-semibold text-white">{f.mia ? 'Vos' : f.de}</span>
            </button>
            {elegidas && <span className={`pointer-events-none absolute right-1.5 top-1.5 grid h-7 w-7 place-items-center rounded-full border-2 border-white ${elegidas.has(f.id) ? 'bg-teal-600 text-white' : 'bg-black/40'}`}>{elegidas.has(f.id) && <Check size={16} strokeWidth={3} />}</span>}
            {f.mia && !elegidas && (
              <button onClick={() => tocarBorrar(f)} aria-label={confirmando === f.id ? 'Confirmar borrar' : 'Borrar mi foto'} title="Borrar mi foto"
                className={`absolute right-1.5 top-1.5 flex h-8 items-center justify-center gap-1 rounded-full text-[12px] font-bold text-white backdrop-blur ${confirmando === f.id ? 'bg-rose-600 px-2.5' : 'w-8 bg-black/60'}`}>
                {borrando === f.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={15} />}{confirmando === f.id && '¿Borrar?'}
              </button>
            )}
          </div>
        ))}
      </div>

      {camara && <Camara quedan={quedan} onFoto={alTomar} cerrar={() => { setCamara(false); recargar() }} />}

      {abierta && (
        <VisorFotos fotos={fotos} actual={abierta} onCambio={setAbierta} cerrar={() => setAbierta(null)} titulo={`Foto de ${abierta.mia ? 'vos' : abierta.de}`}>
          <div className="flex gap-2 p-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
            <button disabled={guardando} onClick={() => guardar([urlAlbum(abierta.ruta)])} className={`${ui.btn} flex-1`}>{guardando ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}Guardar en mi teléfono</button>
            {abierta.mia && (
              <button onClick={() => tocarBorrar(abierta)} aria-label={confirmando === abierta.id ? 'Confirmar borrar' : 'Borrar mi foto'}
                className={`flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-full font-bold text-white ${confirmando === abierta.id ? 'bg-rose-600 px-4' : 'w-12 border border-white/30'}`}>
                {borrando === abierta.id ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}{confirmando === abierta.id && '¿Borrar?'}
              </button>
            )}
          </div>
        </VisorFotos>
      )}
    </div>
  )
}
