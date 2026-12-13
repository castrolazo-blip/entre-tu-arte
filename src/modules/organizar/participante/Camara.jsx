import { useEffect, useRef, useState } from 'react'
import { X, RefreshCw, Loader2, Check } from 'lucide-react'

// Cámara dentro de la app («Registrar el evento»): toma fotos y cada una se guarda sola en el álbum.
// Usa la cámara del teléfono en vivo; si el navegador no la deja usar, abre la cámara del sistema
// (input con capture, que va directo a la cámara y no a la galería).
export default function Camara({ quedan, onFoto, cerrar }) {
  const video = useRef(null)
  const flujo = useRef(null)
  const respaldo = useRef(null)
  const [frente, setFrente] = useState(false)
  const [estado, setEstado] = useState('abriendo')     // abriendo | lista | sin_permiso
  const [guardando, setGuardando] = useState(0)        // fotos subiéndose
  const [destello, setDestello] = useState(false)
  const [ultima, setUltima] = useState(null)           // miniatura de la última toma
  const [restan, setRestan] = useState(quedan)

  useEffect(() => {
    let vivo = true
    async function abrir() {
      setEstado('abriendo')
      flujo.current?.getTracks().forEach(t => t.stop())
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: frente ? 'user' : { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1440 } }, audio: false,
        })
        if (!vivo) { s.getTracks().forEach(t => t.stop()); return }
        flujo.current = s
        if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => {}) }
        setEstado('lista')
      } catch { if (vivo) setEstado('sin_permiso') }
    }
    if (navigator.mediaDevices?.getUserMedia) abrir(); else setEstado('sin_permiso')
    return () => { vivo = false; flujo.current?.getTracks().forEach(t => t.stop()) }
  }, [frente])

  // Bloquea el scroll de la página mientras la cámara está abierta
  useEffect(() => { const o = document.body.style.overflow; document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = o } }, [])

  async function guardar(blob) {
    setRestan(r => r - 1)
    setUltima(URL.createObjectURL(blob))
    setGuardando(n => n + 1)
    try { await onFoto(blob) } catch { setRestan(r => r + 1) }
    finally { setGuardando(n => n - 1) }
  }

  function disparar() {
    if (restan <= 0 || estado !== 'lista') return
    const v = video.current
    const c = document.createElement('canvas')
    c.width = v.videoWidth; c.height = v.videoHeight
    const x = c.getContext('2d')
    if (frente) { x.translate(c.width, 0); x.scale(-1, 1) }   // la selfie se guarda como se ve
    x.drawImage(v, 0, 0, c.width, c.height)
    setDestello(true); setTimeout(() => setDestello(false), 160)
    c.toBlob(b => b && guardar(b), 'image/jpeg', 0.88)
  }

  function delSistema(e) {
    const f = e.target.files?.[0]; e.target.value = ''
    if (f && restan > 0) guardar(f)
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white" role="dialog" aria-label="Cámara">
      <div className="flex items-center justify-between gap-2 px-4 pb-3" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}>
        <button onClick={cerrar} className="grid h-11 w-11 place-items-center rounded-full bg-white/15" aria-label="Cerrar cámara"><X size={22} /></button>
        <p className="rounded-full bg-white/15 px-4 py-2 text-sm font-bold tabular-nums">
          {restan > 0 ? `Te ${restan === 1 ? 'queda 1 foto' : `quedan ${restan} fotos`}` : '¡Usaste todas tus fotos!'}
        </p>
        <span className="h-11 w-11" />
      </div>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <video ref={video} playsInline muted className={`h-full w-full object-cover ${frente ? '-scale-x-100' : ''} ${estado === 'lista' ? '' : 'opacity-0'}`} />
        {destello && <div className="absolute inset-0 bg-white" />}
        {estado === 'abriendo' && <div className="absolute inset-0 grid place-items-center"><Loader2 className="animate-spin" size={34} /></div>}
        {estado === 'sin_permiso' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-8 text-center">
            <p className="text-lg font-bold">No pudimos abrir la cámara aquí</p>
            <p className="text-sm text-white/70">Puede que el navegador no haya dado permiso. Podés usar la cámara del teléfono: la foto se guarda igual en el álbum.</p>
            <button onClick={() => respaldo.current?.click()} disabled={restan <= 0} className="h-12 rounded-2xl bg-[color:var(--sno-acento)] px-6 font-bold text-[#160a05] disabled:opacity-50">Abrir la cámara del teléfono</button>
          </div>
        )}
        <input ref={respaldo} id="camara-sistema" type="file" accept="image/*" capture="environment" onChange={delSistema} className="sr-only" />
      </div>

      <div className="grid grid-cols-3 items-center px-6 pt-5" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 20px)' }}>
        <div className="flex items-center gap-2">
          {ultima && <img src={ultima} alt="Última foto" className="h-12 w-12 rounded-xl border-2 border-white/60 object-cover" />}
          {guardando > 0 ? <Loader2 size={18} className="animate-spin text-white/70" aria-label="Guardando" /> : ultima && <Check size={18} className="text-[#4ade80]" aria-label="Guardada en el álbum" />}
        </div>
        <button onClick={disparar} disabled={restan <= 0 || estado !== 'lista'} aria-label="Tomar foto"
          className="mx-auto grid h-20 w-20 place-items-center rounded-full border-4 border-white disabled:opacity-40">
          <span className="h-[62px] w-[62px] rounded-full bg-white transition active:scale-90" />
        </button>
        <button onClick={() => setFrente(f => !f)} disabled={estado === 'sin_permiso'} className="ml-auto grid h-12 w-12 place-items-center rounded-full bg-white/15 disabled:opacity-40" aria-label="Cambiar cámara"><RefreshCw size={20} /></button>
      </div>
    </div>
  )
}
