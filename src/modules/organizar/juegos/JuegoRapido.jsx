import { useState } from 'react'
import { useRestante, nombreDe, Reloj } from './JuegoMarca.jsx'
import { LETRAS_OPCION, COLORES_OPCION, categoriaRapido } from './rapido.js'

// Tabla de posiciones
export function Posiciones({ s, yoId, grande = false, limite = 10 }) {
  const filas = s.jugadores.map(j => ({ id: j.id, pts: s.puntos?.[j.id] || 0, mas: s.ganados?.[j.id] })).sort((a, b) => b.pts - a.pts)
  return (
    <section className={`rounded-3xl border border-slate-200 bg-white p-4 ${grande ? 'text-3xl' : 'text-[15px]'}`}>
      <ol className="space-y-1.5">
        {filas.slice(0, limite).map((f, i) => (
          <li key={f.id} className={`flex items-center justify-between gap-3 ${f.id === yoId ? 'font-black text-[color:var(--sno-acento-2)]' : ''}`}>
            <span>{['🥇', '🥈', '🥉'][i] || `${i + 1}.`} {nombreDe(s, f.id)}{f.id === yoId ? ' (vos)' : ''}</span>
            <span className="tabular-nums">{s.fase === 'resultado' && f.mas != null && <span className={`mr-2 text-[0.8em] ${f.mas ? 'text-emerald-600' : 'text-slate-400'}`}>{f.mas ? `+${f.mas}` : '+0'}</span>}{f.pts}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Opciones4({ s, elegida, onElegir, grande = false }) {
  const resultado = s.fase === 'resultado'
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {s.opciones.map((o, i) => {
        const bien = resultado && i === s.correcta
        const mal = resultado && i === elegida && i !== s.correcta
        const apagada = (elegida != null && i !== elegida && !resultado) || (resultado && !bien && !mal)
        return (
          <button key={i} onClick={() => onElegir?.(i)} disabled={!onElegir || elegida != null || resultado}
            className={`relative flex items-center gap-3 rounded-2xl p-3 text-left font-bold text-white transition ${COLORES_OPCION[i]} ${grande ? 'min-h-[120px] text-4xl' : 'min-h-[84px] text-[17px]'}
              ${apagada ? 'opacity-30' : ''} ${bien ? 'ring-4 ring-white' : ''} ${elegida === i && !resultado ? 'ring-4 ring-white' : ''}`}>
            <span className={`grid shrink-0 place-items-center rounded-xl bg-black/20 font-black ${grande ? 'h-16 w-16' : 'h-9 w-9'}`}>{bien ? '✓' : mal ? '✗' : LETRAS_OPCION[i]}</span>
            <span className="leading-tight">{o}</span>
          </button>
        )
      })}
    </div>
  )
}

// Vista del jugador
export default function PartidaRapido({ s, yoId, accion }) {
  const seg = useRestante(s)
  const [elegidas, setElegidas] = useState({})
  const elegida = elegidas[s.n] ?? s.respuestas?.[yoId]?.opcion
  const juego = s.jugadores.some(j => j.id === yoId)

  return (
    <div className="space-y-4">
      {s.fase !== 'fin' && (
        <>
          <div className="flex items-center gap-4">
            {s.fase === 'pregunta' ? <Reloj seg={seg} /> : <span className="grid h-16 w-16 place-items-center rounded-full bg-slate-100 text-[26px]">⏱</span>}
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500">Pregunta {s.n} de {s.total} · {categoriaRapido(s.categoria).nombre}</p>
              <p className="text-[22px] font-black leading-tight">{s.pregunta}</p>
            </div>
          </div>
          <Opciones4 s={s} elegida={elegida} onElegir={juego && s.fase === 'pregunta' ? i => { setElegidas(e => ({ ...e, [s.n]: i })); accion('responder', { opcion: i }) } : null} />
          {s.fase === 'pregunta' && <p className="text-center text-[14px] text-slate-500">{elegida != null ? '✓ Respuesta enviada. ' : ''}{s.respondieron.length} de {s.jugadores.length} respondieron</p>}
          {s.fase === 'resultado' && juego && (
            <p className={`rounded-2xl p-3 text-center text-[18px] font-black ${s.ganados?.[yoId] ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
              {s.ganados?.[yoId] ? `¡Bien! +${s.ganados[yoId]} puntos (${(s.respuestas[yoId].ms / 1000).toFixed(1)} s)` : elegida != null ? '✗ No era esa' : '⏰ No alcanzaste a responder'}
            </p>
          )}
        </>
      )}
      {s.fase === 'fin' && <p className="text-[28px] font-black">🏁 Resultados finales</p>}
      {s.fase !== 'pregunta' && <Posiciones s={s} yoId={yoId} />}
    </div>
  )
}

export function TvRapido({ s }) {
  const seg = useRestante(s)
  if (s.fase === 'config') {
    return (
      <div className="m-auto text-center">
        <p className="text-[110px] leading-none">⚡</p>
        <h1 className="mt-6 text-[64px] font-black leading-none tracking-[-0.04em]">El más rápido</h1>
        <p className="mt-3 text-[30px] font-bold text-[color:var(--sno-acento-2)]">{categoriaRapido(s.categoria).nombre}</p>
        <p className="mt-8 text-2xl text-slate-500">Abrí tu enlace en el teléfono y tocá <b className="text-white">🎮 Juegos</b></p>
        {s.jugadores?.length > 0 && <p className="mx-auto mt-6 max-w-4xl text-xl text-slate-400">En la sala: {s.jugadores.map(j => j.nombre).join(' · ')}</p>}
      </div>
    )
  }
  if (s.fase === 'fin') return <div className="mx-auto mt-10 w-full max-w-3xl"><p className="mb-6 text-center text-6xl font-black">🏁 Resultados</p><Posiciones s={s} grande /></div>
  return (
    <div className="mt-6 grid flex-1 items-center gap-10 lg:grid-cols-[1.4fr,1fr]">
      <div className="space-y-6">
        <div className="flex items-center gap-6">
          {s.fase === 'pregunta' && <Reloj seg={seg} grande />}
          <div>
            <p className="text-2xl font-bold uppercase tracking-[0.16em] text-slate-500">Pregunta {s.n} de {s.total}</p>
            <p className="mt-2 text-[56px] font-black leading-[1.02] tracking-[-0.03em]">{s.pregunta}</p>
          </div>
        </div>
        <Opciones4 s={s} grande />
      </div>
      <div className="space-y-4">
        {s.fase === 'pregunta' ? <p className="text-center text-5xl font-bold text-slate-400">{s.respondieron.length} de {s.jugadores.length} respondieron</p> : <Posiciones s={s} grande limite={8} />}
      </div>
    </div>
  )
}
