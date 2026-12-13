import { useEffect, useState } from 'react'
import { urlPublica } from '../../lib/supabase.js'

// Foto del evento: se guarda en el almacenamiento público de la web (no necesita tablas nuevas),
// siempre en la misma ruta por evento. Si no hay foto, se muestra un degradado cálido.
export const rutaFoto = eventoId => `organizar/eventos/${eventoId}.jpg`
export const urlFoto = (eventoId, version = '') => `${urlPublica(rutaFoto(eventoId))}${version ? `?v=${version}` : ''}`

// Degradado de respaldo, distinto por evento pero siempre en la misma familia de color
const FONDOS = [
  'linear-gradient(135deg,#3b1d12 0%,#7a2e14 45%,#e8673c 100%)',
  'linear-gradient(135deg,#1d1a14 0%,#5a3a17 50%,#d89a3a 100%)',
  'linear-gradient(135deg,#2a1420 0%,#6b2440 50%,#e8673c 100%)',
  'linear-gradient(135deg,#14201c 0%,#24493d 50%,#c9773f 100%)',
]
export const fondoDe = id => FONDOS[[...String(id || '')].reduce((s, c) => s + c.charCodeAt(0), 0) % FONDOS.length]

// Capa de imagen para usar detrás de un texto (hero o tarjeta de un plan)
export function FondoFoto({ eventoId, version, className = '' }) {
  const [ok, setOk] = useState(true)
  useEffect(() => { setOk(true) }, [eventoId, version])
  return (
    <div className={`absolute inset-0 ${className}`} style={{ background: fondoDe(eventoId) }} aria-hidden="true">
      {ok && <img src={urlFoto(eventoId, version)} alt="" className="h-full w-full object-cover" onError={() => setOk(false)} />}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0e0e0e] via-[#0e0e0e]/55 to-black/20" />
    </div>
  )
}
