import { ArrowLeft, ChevronRight } from 'lucide-react'
import { CATALOGO, juegoDe } from './catalogo.js'

// Tarjeta con la imagen del juego (el texto va sobre el lado oscuro de la foto)
export function Portada({ j, chico = false, ancho = false, children }) {
  return (
    <span className={`relative block w-full overflow-hidden rounded-3xl bg-[#111] ${chico && !ancho ? 'aspect-[1.75/1]' : chico ? 'aspect-[4.6/1]' : 'aspect-[2.4/1]'}`}>
      <img src={j.img} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover object-right" />
      <span className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent" />
      <span className="relative flex h-full flex-col justify-end p-4 text-left">
        <span className={`font-black leading-tight text-[#ffffff] ${chico ? 'text-[17px]' : 'text-[22px]'}`}>{j.emoji} {j.titulo}</span>
        <span className={`mt-0.5 text-[#ffffffcc] ${chico ? 'text-[12px]' : 'text-[14px]'}`}>{j.subtitulo}</span>
      </span>
      {children}
    </span>
  )
}

const EnVivo = () => (
  <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#0f9f6e] px-2.5 py-1 text-[12px] font-bold text-[#ffffff]">
    <span className="h-2 w-2 animate-pulse rounded-full bg-[#ffffff]" />Abierto ahora
  </span>
)

// Lista de juegos: los invitados ven qué hay aunque el administrador no haya abierto ninguno
export function MenuJuegos({ activo, abrir }) {
  return (
    <div className="space-y-3">
      <div className="px-1">
        <p className="text-[24px] font-bold">🎮 Juegos de la noche</p>
        <p className="text-[14px] text-slate-500">Tocá uno para ver de qué se trata. Cuando el administrador lo abra, esta pantalla te lleva sola.</p>
      </div>
      {CATALOGO.map(j => (
        <button key={j.id} onClick={() => abrir(j.id)} className="block w-full transition active:scale-[0.98]" aria-label={j.titulo}>
          <Portada j={j}>{activo === j.id && <EnVivo />}</Portada>
        </button>
      ))}
    </div>
  )
}

// Explicación de un juego y si ya está abierto
export function DetalleJuego({ id, activo, entrar, volver }) {
  const j = juegoDe(id)
  const abierto = activo === id
  return (
    <div className="space-y-4">
      <button onClick={volver} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-slate-500"><ArrowLeft size={16} />Todos los juegos</button>
      <Portada j={j}>{abierto && <EnVivo />}</Portada>
      <div className="rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-[16px] leading-relaxed">{j.descripcion}</p>
        <p className="mt-4 text-[12px] font-bold uppercase tracking-[0.16em] text-slate-500">Cómo se juega</p>
        <ol className="mt-2 space-y-2">
          {j.pasos.map((p, i) => (
            <li key={i} className="flex gap-3 text-[15px]">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[color:var(--sno-acento-fondo)] text-[13px] font-bold text-[color:var(--sno-acento-2)]">{i + 1}</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
      </div>
      {abierto ? (
        <button onClick={entrar} className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[color:var(--sno-acento)] text-[17px] font-bold text-[#160a05]">
          Entrar al juego<ChevronRight size={20} />
        </button>
      ) : (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-[15px] text-slate-500">
          ⏳ El administrador todavía no activó este juego.<br />Cuando lo abra, esta pantalla te lleva sola.
        </p>
      )}
    </div>
  )
}
