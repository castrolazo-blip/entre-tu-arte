import { useState } from 'react'
import toast from 'react-hot-toast'
import { Camera, Loader2, Download, Trash2, X } from 'lucide-react'
import { ui } from '../marca.jsx'
import { subirFotoAlbum, quitarMiFoto, urlAlbum, mensajeError } from '../servicio.js'
import { guardarEnTelefono } from '../guardarFotos.js'

// Álbum compartido del evento: cada quien sube hasta N fotos y todos las ven y las pueden guardar
export default function AlbumParticipante({ ev, token, recargar }) {
  const [subiendo, setSubiendo] = useState(null)   // «2 de 3» mientras sube
  const [abierta, setAbierta] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const fotos = ev.fotos || []
  const mias = fotos.filter(f => f.mia).length
  const quedan = Math.max(0, (ev.fotos_max || 0) - mias)

  async function elegir(e) {
    const lista = [...(e.target.files || [])].filter(f => f.type.startsWith('image/')); e.target.value = ''
    if (!lista.length) return
    const tomar = lista.slice(0, quedan)
    if (lista.length > quedan) toast(`Solo podés subir ${quedan} más: se suben las primeras ${quedan}.`, { icon: 'ℹ️' })
    let bien = 0
    for (const [i, f] of tomar.entries()) {
      setSubiendo(`${i + 1} de ${tomar.length}`)
      try { await subirFotoAlbum(token, ev.id, f); bien++ } catch (err) { toast.error(mensajeError(err)); break }
    }
    setSubiendo(null)
    if (bien) { toast.success(bien === 1 ? '¡Foto subida al álbum!' : `¡${bien} fotos subidas al álbum!`); recargar() }
  }

  async function guardar(urls) {
    setGuardando(true)
    try {
      const r = await guardarEnTelefono(urls, ev.titulo)
      if (r === 'descargado') toast.success('Descargadas en tu dispositivo')
    } catch { toast.error('No se pudieron guardar las fotos') }
    finally { setGuardando(false) }
  }

  async function quitar(f) {
    if (!window.confirm('¿Quitar esta foto del álbum?')) return
    try { await quitarMiFoto(token, f.id); setAbierta(null); recargar() } catch (e) { toast.error(mensajeError(e)) }
  }

  return (
    <div className="space-y-4">
      <div className={ui.tarjeta}>
        <p className="text-[15px] text-slate-500">Cada quien puede subir hasta <b className="text-slate-700">{ev.fotos_max} {ev.fotos_max === 1 ? 'foto' : 'fotos'}</b>. Todos las ven aquí y las pueden guardar en su teléfono.</p>
        <label className={`${ui.btn} mt-4 h-14 w-full cursor-pointer text-base ${!quedan || subiendo ? 'pointer-events-none opacity-50' : ''}`}>
          {subiendo ? <Loader2 size={19} className="animate-spin" /> : <Camera size={19} />}
          {subiendo ? `Subiendo ${subiendo}…` : quedan ? `Subir fotos (te ${quedan === 1 ? 'queda 1' : `quedan ${quedan}`})` : 'Ya subiste tus fotos'}
          <input id="subir-fotos" type="file" accept="image/*" multiple onChange={elegir} disabled={!quedan || !!subiendo} className="sr-only" />
        </label>
      </div>

      <div className="flex items-center justify-between gap-2">
        <p className="text-[17px] font-bold">{fotos.length} {fotos.length === 1 ? 'foto' : 'fotos'}</p>
        {fotos.length > 0 && <button disabled={guardando} onClick={() => guardar(fotos.map(f => urlAlbum(f.ruta)))} className={ui.btnMini}>{guardando ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}Guardar todas</button>}
      </div>
      {!fotos.length && <p className="text-sm text-slate-500">Todavía nadie subió fotos. ¡Sé el primero! 📸</p>}
      <div className="grid grid-cols-3 gap-1.5">
        {fotos.map(f => (
          <button key={f.id} onClick={() => setAbierta(f)} className="relative aspect-square overflow-hidden rounded-xl bg-slate-100">
            <img src={urlAlbum(f.ruta)} alt={`Foto de ${f.de}`} loading="lazy" className="h-full w-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4 text-left text-[11px] font-semibold text-white">{f.mia ? 'Vos' : f.de}</span>
          </button>
        ))}
      </div>

      {abierta && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black/95" role="dialog" aria-label="Foto">
          <div className="flex items-center justify-between gap-2 p-3" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}>
            <p className="text-sm font-semibold text-white">Foto de {abierta.mia ? 'vos' : abierta.de}</p>
            <button onClick={() => setAbierta(null)} className="grid h-10 w-10 place-items-center rounded-full bg-white/15 text-white" aria-label="Cerrar"><X size={20} /></button>
          </div>
          <img src={urlAlbum(abierta.ruta)} alt={`Foto de ${abierta.de}`} className="min-h-0 flex-1 object-contain" />
          <div className="flex gap-2 p-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
            <button disabled={guardando} onClick={() => guardar([urlAlbum(abierta.ruta)])} className={`${ui.btn} flex-1`}>{guardando ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}Guardar en mi teléfono</button>
            {abierta.mia && <button onClick={() => quitar(abierta)} className="grid h-12 w-12 place-items-center rounded-full border border-white/30 text-white" aria-label="Quitar mi foto"><Trash2 size={18} /></button>}
          </div>
        </div>
      )}
    </div>
  )
}
