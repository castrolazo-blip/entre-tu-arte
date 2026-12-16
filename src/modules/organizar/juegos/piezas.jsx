import { useEffect, useState } from 'react'
import { Volume2 } from 'lucide-react'
import { ui } from '../marca.jsx'
import { LETRAS, letra, celdasFigura, modo } from './bingo.js'
import { hablar, vocesEs, vozElegida, elegirVoz } from './canal.js'

// Bola grande con la letra y el número
export function Bola({ n, grande = false }) {
  if (!n) return (
    <div className={`grid place-items-center rounded-full border-4 border-dashed border-white/20 text-white/40 ${grande ? 'h-56 w-56 text-2xl' : 'h-28 w-28 text-sm'}`}>Sin bolas</div>
  )
  return (
    <div className={`grid place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#f6a27f,#e8673c_55%,#a63c17)] text-[#160a05] shadow-[0_10px_40px_rgba(232,103,60,0.45)] ${grande ? 'h-56 w-56' : 'h-28 w-28'}`}>
      <div className={`grid place-items-center rounded-full bg-[#ffffffee] ${grande ? 'h-40 w-40' : 'h-20 w-20'}`}>
        <span className={`font-black leading-none ${grande ? 'text-3xl' : 'text-sm'}`}>{letra(n)}</span>
        <span className={`-mt-1 font-black leading-none tracking-[-0.04em] ${grande ? 'text-[84px]' : 'text-[38px]'}`}>{n}</span>
      </div>
    </div>
  )
}

// Miniatura de la figura que hay que completar
export function MiniFigura({ id, tam = 10 }) {
  const s = celdasFigura(id)
  const unaDeVarias = modo(id).figuras.length > 1
  return (
    <span className="inline-grid shrink-0 gap-[2px]" style={{ gridTemplateColumns: `repeat(5, ${tam}px)` }} title={modo(id).nombre}>
      {Array.from({ length: 25 }, (_, i) => {
        const on = s.has(`${Math.floor(i / 5)}-${i % 5}`)
        return <span key={i} style={{ width: tam, height: tam }} className={`rounded-[2px] ${on ? (unaDeVarias ? 'bg-[color:var(--sno-acento-2)]' : 'bg-[color:var(--sno-acento)]') : 'bg-white/15'}`} />
      })}
    </span>
  )
}

// Tablero de los 75 números (cantados resaltados)
export function Tablero({ cantados, grande = false }) {
  const set = new Set(cantados)
  const ultimo = cantados[cantados.length - 1]
  return (
    <div className="space-y-1">
      {[0, 1, 2, 3, 4].map(c => (
        <div key={c} className="flex items-center gap-1">
          <span className={`grid shrink-0 place-items-center rounded-md bg-[color:var(--sno-acento)] font-black text-[#160a05] ${grande ? 'h-11 w-11 text-2xl' : 'h-6 w-6 text-[12px]'}`}>{LETRAS[c]}</span>
          <div className="grid flex-1 grid-cols-[repeat(15,minmax(0,1fr))] gap-[3px]">
            {Array.from({ length: 15 }, (_, i) => {
              const n = c * 15 + i + 1
              const sale = set.has(n)
              return (
                <span key={n} className={`grid place-items-center rounded-md font-bold tabular-nums ${grande ? 'h-11 text-xl' : 'h-6 text-[10px]'}
                  ${n === ultimo ? 'bg-[#ffffff] text-[#160a05] ring-2 ring-[color:var(--sno-acento)]' : sale ? 'bg-[color:var(--sno-acento)] text-[#160a05]' : 'bg-white/[0.06] text-white/30'}`}>{n}</span>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

// Cartón del jugador. marcas: Set de números marcados; tocar(n) si se puede marcar
export function Carton({ cart, marcas, tocar, bloqueado }) {
  return (
    <div className="rounded-3xl bg-[#f4efe9] p-2.5 text-[#1b120d] shadow-[0_10px_30px_rgba(0,0,0,0.35)]">
      <div className="grid grid-cols-5 gap-1.5 pb-1.5">
        {LETRAS.split('').map(l => <span key={l} className="grid h-10 place-items-center rounded-xl bg-[color:var(--sno-acento)] text-2xl font-black text-[#160a05]">{l}</span>)}
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {cart.flatMap((filaC, f) => filaC.map((n, c) => {
          if (n === 0) return <span key={`${f}-${c}`} className="grid aspect-square place-items-center rounded-xl bg-[#1b120d] text-[11px] font-black uppercase tracking-wide text-[color:var(--sno-acento-2)]">Libre</span>
          const marcado = marcas.has(n)
          return (
            <button key={`${f}-${c}`} onClick={() => tocar(n)} disabled={bloqueado}
              className={`relative grid aspect-square place-items-center rounded-xl text-[26px] font-black tabular-nums transition active:scale-95
                ${marcado ? 'bg-[color:var(--sno-acento)] text-[#160a05]' : 'bg-[#ffffff] text-[#1b120d]'} ${bloqueado ? 'opacity-60' : ''}`}>
              {n}
              {marcado && <span className="pointer-events-none absolute inset-1.5 rounded-full border-[3px] border-[#160a05]/70" />}
            </button>
          )
        }))}
      </div>
    </div>
  )
}

// Cartel a pantalla completa para todos: ganó, se durmió, bingo falso, adivinó, el último
export const CARTEL_SEG = 7
export function Cartel({ banner, premio, cerrable = true, grande = false }) {
  const [visto, setVisto] = useState(null)
  const [ahora, setAhora] = useState(Date.now())
  useEffect(() => {
    if (!banner || banner.tipo === 'gano') return
    const t = setInterval(() => setAhora(Date.now()), 500)
    return () => clearInterval(t)
  }, [banner])
  if (!banner || visto === banner.t) return null
  if (banner.tipo !== 'gano' && ahora - (banner.recibido || banner.t) > CARTEL_SEG * 1000) return null
  const estilo = {
    gano: 'from-[#e8673c] to-[#f2b134] text-[#160a05]',
    dormido: 'from-[#2a2f6b] to-[#121433] text-white',
    falso: 'from-[#7a1525] to-[#2b0810] text-white',
    adivino: 'from-[#e8673c] to-[#f2b134] text-[#160a05]',
    ultimo: 'from-[#2a2f6b] to-[#121433] text-white',
  }[banner.tipo] || 'from-[#2a2f6b] to-[#121433] text-white'
  const emoji = banner.emoji || { gano: '🏆', dormido: '😴', falso: '🚨' }[banner.tipo]
  return (
    <div className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br p-6 text-center ${estilo}`} role="alert">
      <span className={grande ? 'text-[140px]' : 'text-[84px]'}>{emoji}</span>
      <p className={`mt-2 font-black uppercase leading-[0.95] tracking-[-0.03em] [text-wrap:balance] ${grande ? 'text-[96px]' : 'text-[44px]'}`}>{banner.titulo}</p>
      {banner.frase && <p className={`mt-5 max-w-3xl font-semibold opacity-90 [text-wrap:balance] ${grande ? 'text-4xl' : 'text-xl'}`}>{banner.frase}</p>}
      {banner.tipo === 'gano' && premio && <p className={`mt-6 rounded-full bg-black/15 px-6 py-2 font-bold ${grande ? 'text-4xl' : 'text-lg'}`}>Premio: {premio}</p>}
      {cerrable && <button onClick={() => setVisto(banner.t)} className="mt-10 rounded-full border-2 border-current px-6 py-2 text-base font-bold opacity-80">Cerrar</button>}
    </div>
  )
}

// Elegir la voz del cantor en ESTE aparato (las voces dependen del teléfono, la compu o la tele)
export function ElegirVoz({ tipo = 'mujer', compacto = false }) {
  const [voces, setVoces] = useState(() => vocesEs())
  const [elegida, setElegida] = useState(vozElegida)
  useEffect(() => {
    const s = window.speechSynthesis
    if (!s) return
    const cargar = () => setVoces(vocesEs())
    cargar()
    s.addEventListener?.('voiceschanged', cargar)
    const t = setTimeout(cargar, 1200)
    return () => { s.removeEventListener?.('voiceschanged', cargar); clearTimeout(t) }
  }, [])
  if (!window.speechSynthesis) return null
  const cambiar = v => { setElegida(v); elegirVoz(v); hablar('Be, cinco. ¡Bienvenidos al bingo!', tipo) }
  const natural = v => /(natural|neural|online|premium|enhanced|mejorada|wavenet|siri)/i.test(v.name)
  const hayNatural = voces.some(natural)
  return (
    <div>
      {!compacto && <p className="mb-2 text-[13px] font-bold text-slate-500">Voz de este aparato</p>}
      <div className="flex gap-2">
        <select className={`${ui.campo} min-w-0 flex-1`} value={elegida} onChange={e => cambiar(e.target.value)}>
          <option value="">Automática (la más natural)</option>
          {voces.map(v => <option key={v.name} value={v.name}>{natural(v) ? '✨ ' : ''}{v.name.replace(/^Microsoft\s+/, '')} · {v.lang}</option>)}
        </select>
        <button type="button" onClick={() => hablar('Be, cinco. ¡Bienvenidos al bingo!', tipo)} className={`${ui.btnSuave} h-12 shrink-0`}><Volume2 size={16} />Probar</button>
      </div>
      {!compacto && <p className="mt-1.5 text-[12px] text-slate-500">
        {hayNatural ? 'Las que tienen ✨ suenan más naturales.' : 'Este aparato solo tiene voces básicas.'}{' '}
        Para una voz más humana: en <b>iPhone</b>, Ajustes › Accesibilidad › Contenido leído › Voces › Español (México) y descargá una «mejorada» (Paulina o Mónica). En <b>Android</b>, instalá «Servicios de voz de Google». En <b>compu o tele</b>, abrí el juego en <b>Microsoft Edge</b>: trae voces naturales gratis (Dalia, Jorge).
      </p>}
    </div>
  )
}
