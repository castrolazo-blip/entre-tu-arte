import { useEffect, useState } from 'react'
import { recargarFresca } from '../../components/ErrorBoundary.jsx'

// Si nos organizamos! · identidad propia (independiente de Entre tu Arte)
export const NOMBRE_APP = 'Si nos organizamos!'
export const COLOR_APP = '#0e0e0e'

// Logotipo: «si nos organizamos.» con el punto en naranja (claro/chica se mantienen por compatibilidad)
export function Marca({ chica = false }) {
  return (
    <span className={`inline-block font-bold leading-[0.95] tracking-[-0.03em] text-[color:var(--sno-texto,#f3f1ee)] ${chica ? 'text-[19px]' : 'text-[26px]'}`}>
      si nos<br />organizamos<span className="text-[color:var(--sno-acento,#e8673c)]">.</span>
    </span>
  )
}

// Título de la pestaña, color del navegador y noindex mientras se está en la aplicación
export function useTituloApp(titulo) {
  useEffect(() => {
    const previo = document.title
    const meta = document.querySelector('meta[name="theme-color"]')
    const colorPrevio = meta?.getAttribute('content')
    document.title = titulo ? `${titulo} · ${NOMBRE_APP}` : NOMBRE_APP
    meta?.setAttribute('content', COLOR_APP)
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow'
    document.head.appendChild(robots)
    return () => { document.title = previo; if (colorPrevio) meta?.setAttribute('content', colorPrevio); robots.remove() }
  }, [titulo])
}

// Clases reutilizables
export const ui = {
  fondo: 'sno min-h-screen',
  tarjeta: 'rounded-3xl border border-slate-200 bg-white p-5',
  btn: 'inline-flex h-12 items-center justify-center gap-2 rounded-full bg-teal-700 px-6 font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50',
  btnSuave: 'inline-flex h-12 items-center justify-center gap-2 rounded-full border border-teal-700/25 bg-white px-5 font-semibold text-teal-800 transition hover:border-teal-700 disabled:opacity-50',
  btnMini: 'inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-[13px] font-semibold text-slate-700 transition hover:border-teal-700 hover:text-teal-800 disabled:opacity-50',
  campo: 'h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-[15px] outline-none transition focus:border-teal-700 focus:bg-white',
  etiqueta: 'block text-[13px] font-semibold text-slate-700',
  chip: 'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-bold',
}

export const ESTADOS = {
  disponibilidad: { texto: 'Marcando fechas', clase: 'bg-amber-100 text-amber-800' },
  votacion:       { texto: 'En votación',     clase: 'bg-sky-100 text-sky-800' },
  cerrada:        { texto: 'Votación cerrada', clase: 'bg-violet-100 text-violet-800' },
  confirmado:     { texto: 'Confirmado',      clase: 'bg-emerald-100 text-emerald-800' },
  cancelado:      { texto: 'Cancelado',       clase: 'bg-slate-200 text-slate-600' },
}

export function ChipEstado({ estado }) {
  const e = ESTADOS[estado] || ESTADOS.disponibilidad
  return <span className={`${ui.chip} ${e.clase}`}>{e.texto}</span>
}

// Aviso de versión nueva: dentro de la app no se recarga sola (para no perder lo que se está
// escribiendo); actualizacion.js avisa con el evento «eta-version-nueva» y aquí se ofrece actualizar.
export function AvisoVersionNueva() {
  const [hay, setHay] = useState(false)
  useEffect(() => {
    const f = () => setHay(true)
    window.addEventListener('eta-version-nueva', f)
    return () => window.removeEventListener('eta-version-nueva', f)
  }, [])
  if (!hay) return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-4 pt-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}>
      <div className="mx-auto flex max-w-xl items-center gap-3 rounded-2xl bg-[color:var(--sno-acento)] p-3 pl-4 text-[#160a05] shadow-2xl">
        <p className="flex-1 text-sm font-bold">Hay una versión nueva de la app</p>
        <button onClick={recargarFresca} className="h-10 shrink-0 rounded-xl bg-[#160a05] px-4 text-sm font-bold text-white">Actualizar</button>
      </div>
    </div>
  )
}
