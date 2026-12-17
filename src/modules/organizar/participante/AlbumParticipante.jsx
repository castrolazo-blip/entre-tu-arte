import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { Camera, Loader2, Download, Trash2, X, ImagePlus } from 'lucide-react'
import { ui } from '../marca.jsx'
import { subirFotoAlbum, quitarMiFoto, urlAlbum, mensajeError, esDeGaleria } from '../servicio.js'
import { guardarEnTelefono } from '../guardarFotos.js'
import Camara from './Camara.jsx'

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
    } catch { toast.error('No se pudieron guardar las fotos') }
    finally { setGuardando(false) }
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
        {fotos.length > 0 && <button disabled={guardando} onClick={() => guardar(fotos.map(f => urlAlbum(f.ruta)))} className={ui.btnMini}>{guardando ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}Guardar todas</button>}
      </div>
      {!fotos.length && <p className="text-sm text-slate-500">Todavía no hay fotos. ¡Tomá la primera! 📸</p>}
      <div className="grid grid-cols-3 gap-1.5">
        {fotos.map(f => (
          <div key={f.id} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100">
            <button onClick={() => setAbierta(f)} className="block h-full w-full" aria-label={`Ver foto de ${f.mia ? 'vos' : f.de}`}>
              <img src={urlAlbum(f.ruta)} alt={`Foto de ${f.de}`} loading="lazy" className="h-full w-full object-cover" />
              <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4 text-left text-[11px] font-semibold text-white">{f.mia ? 'Vos' : f.de}</span>
            </button>
            {f.mia && (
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
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95" role="dialog" aria-label="Foto">
          <div className="flex items-center justify-between gap-2 p-3" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}>
            <p className="text-sm font-semibold text-white">Foto de {abierta.mia ? 'vos' : abierta.de}</p>
            <button onClick={() => setAbierta(null)} className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white" aria-label="Cerrar"><X size={20} /></button>
          </div>
          <img src={urlAlbum(abierta.ruta)} alt={`Foto de ${abierta.de}`} className="min-h-0 flex-1 object-contain" />
          <div className="flex gap-2 p-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
            <button disabled={guardando} onClick={() => guardar([urlAlbum(abierta.ruta)])} className={`${ui.btn} flex-1`}>{guardando ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}Guardar en mi teléfono</button>
            {abierta.mia && (
              <button onClick={() => tocarBorrar(abierta)} aria-label={confirmando === abierta.id ? 'Confirmar borrar' : 'Borrar mi foto'}
                className={`flex h-12 shrink-0 items-center justify-center gap-1.5 rounded-full font-bold text-white ${confirmando === abierta.id ? 'bg-rose-600 px-4' : 'w-12 border border-white/30'}`}>
                {borrando === abierta.id ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}{confirmando === abierta.id && '¿Borrar?'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
