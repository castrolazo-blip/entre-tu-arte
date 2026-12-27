import { useState } from 'react'
import { useRestante, nombreDe, Reloj } from './JuegoMarca.jsx'
import { LETRAS, COLORES, categoriaTrivia, nivelDe } from './trivia.js'

// Trivia de menos a más · pantallas del jugador y de la TV (todo lo de este juego vive aquí)

// Tabla de posiciones: aciertos (y, si empatan, el tiempo)
export function PosicionesTrivia({ s, yoId, grande = false, limite = 10 }) {
  const filas = s.orden.map(id => ({ id, a: s.aciertos?.[id] || 0, mas: s.ganados?.[id] }))
  return (
    <section className={`rounded-3xl border border-slate-200 bg-white p-4 ${grande ? 'text-3xl' : 'text-[15px]'}`}>
      <ol className="space-y-1.5">
        {filas.slice(0, limite).map((f, i) => (
          <li key={f.id} className={`flex items-center justify-between gap-3 ${f.id === yoId ? 'font-black text-[color:var(--sno-acento-2)]' : ''}`}>
            <span>{['🥇', '🥈', '🥉'][i] || `${i + 1}.`} {nombreDe(s, f.id)}{f.id === yoId ? ' (vos)' : ''}</span>
            <span className="tabular-nums">
              {s.fase === 'resultado' && f.mas != null && <span className={`mr-2 text-[0.8em] ${f.mas ? 'text-emerald-600' : 'text-slate-400'}`}>{f.mas ? '+1' : '+0'}</span>}
              {f.a} {f.a === 1 ? 'acierto' : 'aciertos'}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Opciones({ s, elegida, onElegir, grande = false }) {
  const resultado = s.fase === 'resultado'
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {s.opciones.map((o, i) => {
        const bien = resultado && i === s.correcta
        const mal = resultado && i === elegida && i !== s.correcta
        const apagada = (elegida != null && i !== elegida && !resultado) || (resultado && !bien && !mal)
        return (
          <button key={i} onClick={() => onElegir?.(i)} disabled={!onElegir || elegida != null || resultado}
            className={`relative flex items-center gap-3 rounded-2xl p-3 text-left font-bold text-white transition ${COLORES[i]} ${grande ? 'min-h-[120px] text-4xl' : 'min-h-[84px] text-[17px]'}
              ${apagada ? 'opacity-30' : ''} ${bien ? 'ring-4 ring-white' : ''} ${elegida === i && !resultado ? 'ring-4 ring-white' : ''}`}>
            <span className={`grid shrink-0 place-items-center rounded-xl bg-black/20 font-black ${grande ? 'h-16 w-16' : 'h-9 w-9'}`}>{bien ? '✓' : mal ? '✗' : LETRAS[i]}</span>
            <span className="leading-tight">{o}</span>
          </button>
        )
      })}
    </div>
  )
}

// Aviso entre niveles: «Nivel 2 · Medio»
function CambioNivel({ s, grande = false }) {
  const nv = nivelDe(s.nivel)
  return (
    <div className="m-auto py-10 text-center">
      <p className={grande ? 'text-[120px] leading-none' : 'text-[72px] leading-none'}>{nv.emoji}</p>
      <p className={`mt-4 font-bold uppercase tracking-[0.18em] text-slate-500 ${grande ? 'text-3xl' : 'text-[14px]'}`}>{s.nivel === 1 ? '¡Empezamos!' : '¡Sube la dificultad!'}</p>
      <p className={`font-black leading-none tracking-[-0.03em] ${grande ? 'mt-4 text-[96px]' : 'mt-2 text-[44px]'}`}>Nivel {s.nivel} · {nv.nombre}</p>
      <p className={`mt-4 text-slate-500 ${grande ? 'text-3xl' : 'text-[15px]'}`}>{s.porNivel} preguntas · {categoriaTrivia(s.categoria).nombre}</p>
    </div>
  )
}

function Encabezado({ s, grande = false }) {
  const nv = nivelDe(s.nivel)
  return <p className={`font-bold uppercase tracking-[0.14em] text-slate-500 ${grande ? 'text-2xl' : 'text-[12px]'}`}>{nv.emoji} {nv.nombre} · pregunta {s.n} de {s.total}</p>
}

// Vista del jugador
export default function PartidaTrivia({ s, yoId, accion }) {
  const seg = useRestante(s)
  const [elegidas, setElegidas] = useState({})
  const elegida = elegidas[s.n] ?? s.respuestas?.[yoId]?.opcion
  const juego = s.orden.includes(yoId)

  if (s.fase === 'nivel') return <CambioNivel s={s} />
  return (
    <div className="space-y-4">
      {s.fase !== 'fin' && (
        <>
          <div className="flex items-center gap-4">
            {s.fase === 'pregunta' ? <Reloj seg={seg} /> : <span className="grid h-16 w-16 place-items-center rounded-full bg-slate-100 text-[26px]">🧠</span>}
            <div className="min-w-0 flex-1">
              <Encabezado s={s} />
              <p className="text-[22px] font-black leading-tight">{s.pregunta}</p>
            </div>
          </div>
          <Opciones s={s} elegida={elegida} onElegir={juego && s.fase === 'pregunta' ? i => { setElegidas(e => ({ ...e, [s.n]: i })); accion('responder', { opcion: i }) } : null} />
          {s.fase === 'pregunta' && <p className="text-center text-[14px] text-slate-500">{elegida != null ? '✓ Respuesta enviada. ' : ''}{s.respondieron.length} de {s.orden.length} respondieron</p>}
          {s.fase === 'resultado' && juego && (
            <p className={`rounded-2xl p-3 text-center text-[18px] font-black ${s.ganados?.[yoId] ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
              {s.ganados?.[yoId] ? '¡Correcto! +1 acierto' : elegida != null ? '✗ No era esa' : '⏰ No alcanzaste a responder'}
            </p>
          )}
        </>
      )}
      {s.fase === 'fin' && <p className="text-[28px] font-black">🏁 Resultados finales</p>}
      {s.fase !== 'pregunta' && <PosicionesTrivia s={s} yoId={yoId} />}
    </div>
  )
}

export function TvTrivia({ s }) {
  const seg = useRestante(s)
  if (s.fase === 'nivel') return <CambioNivel s={s} grande />
  if (s.fase === 'fin') return <div className="mx-auto mt-10 w-full max-w-3xl"><p className="mb-6 text-center text-6xl font-black">🏁 Resultados</p><PosicionesTrivia s={s} grande /></div>
  return (
    <div className="mt-6 grid flex-1 items-center gap-10 lg:grid-cols-[1.4fr,1fr]">
      <div className="space-y-6">
        <div className="flex items-center gap-6">
          {s.fase === 'pregunta' && <Reloj seg={seg} grande />}
          <div>
            <Encabezado s={s} grande />
            <p className="mt-2 text-[56px] font-black leading-[1.02] tracking-[-0.03em]">{s.pregunta}</p>
          </div>
        </div>
        <Opciones s={s} grande />
      </div>
      <div className="space-y-4">
        {s.fase === 'pregunta' ? <p className="text-center text-5xl font-bold text-slate-400">{s.respondieron.length} de {s.orden.length} respondieron</p> : <PosicionesTrivia s={s} grande limite={8} />}
      </div>
    </div>
  )
}
