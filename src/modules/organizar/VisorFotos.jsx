import { useEffect, useLayoutEffect, useRef } from 'react'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { urlAlbum } from './servicio.js'

// Visor de fotos a pantalla completa: se pasa de una a otra deslizando (o con flechas en computadora).
// actual = foto visible; onCambio(f) avisa al deslizar, así las acciones (children) usan la foto que se ve.
export default function VisorFotos({ fotos, actual, onCambio, cerrar, titulo, children }) {
  const caja = useRef(null)
  const i = Math.max(0, fotos.findIndex(f => f.id === actual.id))

  // Al abrir (o si llegan fotos nuevas) se ubica en la foto actual sin animación
  useLayoutEffect(() => {
    const c = caja.current
    if (c) c.scrollLeft = i * c.clientWidth
  }, [fotos]) // eslint-disable-line react-hooks/exhaustive-deps

  function alDeslizar() {
    const c = caja.current
    const f = fotos[Math.round(c.scrollLeft / c.clientWidth)]
    if (f && f.id !== actual.id) onCambio(f)
  }
  const ir = d => caja.current?.scrollBy({ left: d * caja.current.clientWidth, behavior: 'smooth' })

  useEffect(() => {
    const tecla = e => { if (e.key === 'ArrowRight') ir(1); else if (e.key === 'ArrowLeft') ir(-1); else if (e.key === 'Escape') cerrar() }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [cerrar])

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/95" role="dialog" aria-label="Fotos">
      <div className="flex items-center justify-between gap-2 p-3" style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 12px)' }}>
        <p className="min-w-0 truncate text-sm font-semibold text-white">{titulo}{fotos.length > 1 && <span className="ml-2 font-normal text-white/60">{i + 1} de {fotos.length}</span>}</p>
        <button onClick={cerrar} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 text-white" aria-label="Cerrar"><X size={20} /></button>
      </div>
      <div className="relative min-h-0 flex-1">
        <div ref={caja} onScroll={alDeslizar} className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain" style={{ scrollbarWidth: 'none' }}>
          {fotos.map((f, k) => (
            <div key={f.id} className="flex h-full w-full shrink-0 snap-center items-center justify-center">
              <img src={urlAlbum(f.ruta)} alt={f.de ? `Foto de ${f.de}` : ''} loading={Math.abs(k - i) <= 1 ? 'eager' : 'lazy'} draggable={false} className="max-h-full max-w-full object-contain" />
            </div>
          ))}
        </div>
        {i > 0 && <button onClick={() => ir(-1)} aria-label="Foto anterior" className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white sm:grid"><ChevronLeft size={24} /></button>}
        {i < fotos.length - 1 && <button onClick={() => ir(1)} aria-label="Foto siguiente" className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white sm:grid"><ChevronRight size={24} /></button>}
      </div>
      {children}
    </div>
  )
}
