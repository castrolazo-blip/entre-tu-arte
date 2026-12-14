import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Smartphone, X, Share, MoreVertical, SquarePlus } from 'lucide-react'
import { ui } from './marca.jsx'

// «Crear acceso directo»: deja Si nos organizamos! en la pantalla de inicio del teléfono,
// abriendo directo en el enlace de cada quien (como una app, sin buscar el enlace en WhatsApp).

let instalar = null // aviso nativo de Chrome/Android, cuando el navegador lo ofrece
const oyentes = new Set()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); instalar = e; oyentes.forEach(f => f()) })
  window.addEventListener('appinstalled', () => { instalar = null; oyentes.forEach(f => f()) })
}

export const enPantallaInicio = () =>
  typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true)

const esIphone = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
const esAndroid = () => /Android/i.test(navigator.userAgent)

// Manifiesto propio de cada página: el acceso directo abre en `ruta` (con el enlace privado incluido)
export function ponerManifiesto(ruta, id) {
  const o = window.location.origin
  const m = {
    id, name: 'Si nos organizamos!', short_name: 'Organizamos', lang: 'es',
    start_url: o + ruta, scope: o + '/organizar/', display: 'standalone',
    background_color: '#0e0e0e', theme_color: '#0e0e0e',
    icons: [
      { src: o + '/organizar/icono-192.png', sizes: '192x192', type: 'image/png' },
      { src: o + '/organizar/icono-512.png', sizes: '512x512', type: 'image/png' },
    ],
  }
  let link = document.querySelector('link[rel="manifest"]')
  if (!link) { link = document.createElement('link'); link.rel = 'manifest'; document.head.appendChild(link) }
  link.href = 'data:application/manifest+json,' + encodeURIComponent(JSON.stringify(m))
}

export default function AccesoDirecto({ ruta, id, texto, clave }) {
  const llave = `sno-acceso-${clave}`
  const [oculto, setOculto] = useState(() => { try { return localStorage.getItem(llave) === '1' } catch { return false } })
  const [ayuda, setAyuda] = useState(false)
  const [, refrescar] = useState(0)

  useEffect(() => { ponerManifiesto(ruta, id) }, [ruta, id])
  useEffect(() => { const f = () => refrescar(x => x + 1); oyentes.add(f); return () => oyentes.delete(f) }, [])

  if (enPantallaInicio() || oculto) return null

  function cerrar() { setOculto(true); try { localStorage.setItem(llave, '1') } catch { /* */ } }

  async function crear() {
    if (instalar) {
      const e = instalar
      instalar = null
      e.prompt()
      const r = await e.userChoice.catch(() => null)
      if (r?.outcome === 'accepted') { toast.success('¡Listo! Ya lo tenés en tu pantalla de inicio'); cerrar() }
      return
    }
    setAyuda(true)
  }

  const iphone = esIphone()
  const android = esAndroid()

  return (
    <>
      <div className="relative flex items-center gap-3 rounded-3xl border border-[rgba(232,103,60,0.4)] bg-[color:var(--sno-acento-fondo)] p-4 pr-10">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[color:var(--sno-acento)] text-[#160a05]"><Smartphone size={22} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold">Tenelo a un toque</span>
          <span className="block text-[13px] text-slate-500">{texto}</span>
          <button onClick={crear} className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-full bg-[color:var(--sno-acento)] px-4 text-[14px] font-bold text-[#160a05]">
            <SquarePlus size={16} />Crear acceso directo
          </button>
        </span>
        <button onClick={cerrar} className="absolute right-3 top-3 rounded-full p-1 text-slate-400" aria-label="No mostrar más"><X size={18} /></button>
      </div>

      {ayuda && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={() => setAyuda(false)}>
          <div className={`${ui.tarjeta} w-full max-w-md`} onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold">Crear acceso directo</h2>
              <button onClick={() => setAyuda(false)} className="rounded-full p-1 text-slate-400" aria-label="Cerrar"><X size={20} /></button>
            </div>
            {iphone ? (
              <ol className="space-y-3 text-[15px]">
                <Paso n={1}>Tocá el botón <b>Compartir</b> <Share size={17} className="inline -mt-1" /> (abajo en Safari, arriba en Chrome).</Paso>
                <Paso n={2}>Bajá y elegí <b>«Agregar a inicio»</b>.</Paso>
                <Paso n={3}>Tocá <b>«Agregar»</b>. Listo: aparece el ícono <b>Organizamos</b> en tu pantalla.</Paso>
              </ol>
            ) : android ? (
              <ol className="space-y-3 text-[15px]">
                <Paso n={1}>Tocá el menú <MoreVertical size={17} className="inline -mt-1" /> arriba a la derecha.</Paso>
                <Paso n={2}>Elegí <b>«Agregar a la pantalla principal»</b> o <b>«Instalar aplicación»</b>.</Paso>
                <Paso n={3}>Confirmá con <b>«Agregar»</b> o <b>«Instalar»</b>.</Paso>
              </ol>
            ) : (
              <p className="text-[15px] text-slate-600">Abrí este mismo enlace en tu teléfono y tocá ahí «Crear acceso directo». En la computadora podés guardarlo como favorito.</p>
            )}
            {(iphone || android) && <p className="mt-4 rounded-2xl bg-slate-50 p-3 text-[13px] text-slate-500">Si abriste el enlace desde WhatsApp y no ves esas opciones, tocá «Abrir en el navegador» primero.</p>}
            <button onClick={() => { setAyuda(false); cerrar() }} className={`${ui.btnSuave} mt-4 w-full`}>Ya lo agregué</button>
          </div>
        </div>
      )}
    </>
  )
}

function Paso({ n, children }) {
  return (
    <li className="flex gap-3">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[color:var(--sno-acento)] text-[14px] font-bold text-[#160a05]">{n}</span>
      <span className="pt-0.5">{children}</span>
    </li>
  )
}
