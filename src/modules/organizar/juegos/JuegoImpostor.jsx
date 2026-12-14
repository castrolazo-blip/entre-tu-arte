import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { revelar } from './marcas.js'
import { useRestante, nombreDe, Reloj } from './JuegoMarca.jsx'

const esImpostor = (s, id) => !!id && revelar(s.impostor) === id

// Marcador acumulado entre rondas
export function Marcador({ s, grande = false }) {
  const filas = Object.entries(s.marcador || {}).filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1])
  if (!filas.length) return null
  return (
    <section className={`rounded-3xl border border-slate-200 bg-white p-4 ${grande ? 'text-3xl' : ''}`}>
      <p className={`font-bold ${grande ? 'text-4xl' : 'text-[15px]'}`}>Marcador de la noche</p>
      <ol className="mt-2 space-y-1">
        {filas.map(([id, p], i) => (
          <li key={id} className="flex justify-between gap-3"><span>{['🥇', '🥈', '🥉'][i] || `${i + 1}.`} <b>{nombreDe(s, id)}</b></span><span className="tabular-nums text-slate-500">{p} pts</span></li>
        ))}
      </ol>
    </section>
  )
}

function Resultado({ s, grande = false }) {
  const r = s.resultado
  if (!r) return null
  const imp = revelar(s.impostor)
  return (
    <section className={`rounded-3xl border p-5 ${r.ganador === 'grupo' ? 'border-emerald-500/50 bg-emerald-50' : 'border-rose-500/50 bg-rose-50'} ${grande ? 'text-center' : ''}`}>
      <p className={`font-black ${grande ? 'text-6xl' : 'text-[26px]'}`}>{r.ganador === 'grupo' ? '🎉 Ganó el grupo' : '🕵️ Ganó el impostor'}</p>
      <p className={`mt-2 ${grande ? 'text-3xl' : 'text-[16px]'}`}>La palabra era <b>«{revelar(s.palabra)}»</b>. El impostor: <b>{nombreDe(s, imp)}</b>{s.idea ? <>, que solo sabía «{revelar(s.idea)}»</> : null}.</p>
      {r.votos && Object.keys(r.votos).length > 0 && (
        <div className={`mt-3 grid gap-1 ${grande ? 'text-2xl' : 'text-[14px]'} text-slate-600`}>
          {Object.entries(r.votos).map(([de, a]) => <span key={de}>{nombreDe(s, de)} votó por <b>{nombreDe(s, a)}</b>{a === imp ? ' ✓' : ''}</span>)}
        </div>
      )}
    </section>
  )
}

// Vista del jugador (también del organizador cuando juega)
export default function PartidaImpostor({ s, yoId, accion, puedeVerSecreto = false }) {
  const [ver, setVer] = useState(false)
  const [texto, setTexto] = useState('')
  const seg = useRestante(s)
  const juego = s.orden.includes(yoId)
  const soyImpostor = esImpostor(s, yoId)
  const miTurno = s.fase === 'pistas' && s.turno?.id === yoId
  // Mi voto lo recuerda solo mi teléfono: nadie más ve a quién voté hasta el final
  const [votos, setVotos] = useState({})
  const miVoto = votos[s.turno?.n]

  return (
    <div className="space-y-4">
      {/* Tu palabra (se tapa para que nadie la vea de reojo) */}
      {s.fase !== 'fin' && (juego || puedeVerSecreto) && (
        <button onClick={() => setVer(v => !v)} className="w-full rounded-3xl border-2 border-dashed border-slate-200 bg-white p-5 text-center">
          {!ver ? (
            <span className="flex items-center justify-center gap-2 text-[17px] font-bold text-slate-500"><Eye size={19} />{juego ? 'Tocá para ver tu palabra' : 'Ver la palabra y el impostor'}</span>
          ) : juego && soyImpostor ? (
            <span className="block">
              <span className="block text-[46px] leading-none">🤫</span>
              <span className="mt-2 block text-[28px] font-black">Sos el impostor</span>
              {s.idea && <span className="mx-auto mt-3 block max-w-xs rounded-2xl bg-[color:var(--sno-acento-fondo)] px-4 py-3 text-[18px] font-bold text-[color:var(--sno-acento-2)]">💡 Idea vaga: {revelar(s.idea)}</span>}
              <span className="mt-2 block text-[15px] text-slate-500">Categoría: <b>{s.catPalabra}</b>. Disimulá y adiviná la palabra.</span>
              <span className="mt-3 flex items-center justify-center gap-1.5 text-[13px] text-slate-400"><EyeOff size={14} />Tocá para tapar</span>
            </span>
          ) : (
            <span className="block">
              <span className="block text-[12px] font-bold uppercase tracking-[0.16em] text-slate-500">{juego ? 'Tu palabra' : `Palabra · impostor: ${nombreDe(s, revelar(s.impostor))}`}</span>
              <span className="mt-2 block break-words text-[34px] font-black leading-tight text-[color:var(--sno-acento-2)]">{revelar(s.palabra)}</span>
              <span className="mt-1 block text-[13px] text-slate-500">{s.catPalabra}</span>
              <span className="mt-3 flex items-center justify-center gap-1.5 text-[13px] text-slate-400"><EyeOff size={14} />Tocá para tapar</span>
            </span>
          )}
        </button>
      )}
      {!juego && !puedeVerSecreto && s.fase !== 'fin' && <p className="rounded-2xl bg-slate-50 p-4 text-center text-[15px] text-slate-600">Entraste con la ronda empezada: jugás en la próxima. Mientras, mirá las pistas.</p>}

      {s.fase === 'pistas' && (
        <section className={`flex items-center gap-4 rounded-3xl border p-4 ${miTurno ? 'border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)]' : 'border-slate-200 bg-white'}`}>
          {s.turno.restanMs != null ? <Reloj seg={seg} /> : <span className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[color:var(--sno-acento)] text-[28px]">✍️</span>}
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500">Vuelta {s.vuelta} de {s.vueltas}</p>
            <p className="text-[22px] font-black leading-tight">{miTurno ? '¡Tu turno!' : `Turno de ${nombreDe(s, s.turno.id)}`}</p>
            <p className="text-[14px] text-slate-500">{miTurno ? 'Escribí tu pista de una palabra y decila en voz alta.' : 'Está escribiendo su pista. Escuchala: ¿le suena a la palabra?'}</p>
          </div>
        </section>
      )}
      {miTurno && (
        <form onSubmit={e => { e.preventDefault(); if (texto.trim()) { accion('pista', { texto: texto.trim().slice(0, 30) }); setTexto('') } }} className="flex gap-2">
          <input value={texto} onChange={e => setTexto(e.target.value)} maxLength={30} placeholder="Escribí tu pista" autoFocus
            className="h-14 min-w-0 flex-1 rounded-2xl border-2 border-[color:var(--sno-acento)] bg-white px-4 text-[17px] outline-none" />
          <button disabled={!texto.trim()} className="h-14 shrink-0 rounded-2xl bg-[color:var(--sno-acento)] px-5 text-[17px] font-bold text-[#160a05] disabled:opacity-40">Listo</button>
        </form>
      )}

      {s.fase === 'votacion' && (
        <section className="rounded-3xl border border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)] p-4">
          <div className="flex items-center gap-4">
            <Reloj seg={seg} />
            <div>
              <p className="text-[22px] font-black leading-tight">¿Quién es el impostor?</p>
              <p className="text-[14px] text-slate-500">{s.votaron.length} de {s.orden.length} votaron{miVoto ? ' · podés cambiar tu voto' : ''}</p>
            </div>
          </div>
          {juego && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {s.orden.filter(id => id !== yoId).map(id => (
                <button key={id} onClick={() => { setVotos(v => ({ ...v, [s.turno.n]: id })); accion('votar', { id }) }}
                  className={`h-14 rounded-2xl border-2 text-[17px] font-bold ${miVoto === id ? 'border-[color:var(--sno-acento)] bg-[color:var(--sno-acento)] text-[#160a05]' : 'border-slate-200 bg-white'}`}>
                  {miVoto === id ? '✓ ' : ''}{nombreDe(s, id)}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {s.fase === 'ultima' && (
        <section className="rounded-3xl border border-rose-500/50 bg-rose-50 p-4">
          <div className="flex items-center gap-4">
            <Reloj seg={seg} />
            <p className="text-[20px] font-black leading-tight">{soyImpostor ? '¡Te descubrieron! Última oportunidad: ¿cuál es la palabra?' : `¡Descubrieron a ${nombreDe(s, revelar(s.impostor))}! Está intentando adivinar la palabra…`}</p>
          </div>
          {soyImpostor && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {s.opciones.map(o => <button key={o} onClick={() => accion('adivinar', { opcion: o })} className="min-h-14 rounded-2xl border-2 border-slate-200 bg-white p-2 text-[15px] font-bold">{o}</button>)}
            </div>
          )}
        </section>
      )}

      {s.fase === 'fin' && <><Resultado s={s} /><Marcador s={s} /></>}

      {s.pistas.length > 0 && <Pistas s={s} />}
    </div>
  )
}

function Pistas({ s, grande = false }) {
  return (
    <section className={grande ? '' : 'rounded-3xl border border-slate-200 bg-white p-4'}>
      <p className={`font-bold text-slate-500 ${grande ? 'text-2xl' : 'text-[13px]'}`}>Pistas</p>
      <div className={`mt-2 flex flex-wrap gap-2 ${grande ? 'text-3xl' : 'text-[15px]'}`}>
        {s.pistas.map((p, i) => (
          <span key={i} className="rounded-full border border-slate-200 px-3 py-1.5"><b>{nombreDe(s, p.id)}:</b> {p.texto || '🗣️'}</span>
        ))}
      </div>
    </section>
  )
}

// En la tele: nunca muestra la palabra ni al impostor hasta el final
export function TvImpostor({ s }) {
  const seg = useRestante(s)
  if (s.fase === 'config') {
    return (
      <div className="m-auto text-center">
        <p className="text-[110px] leading-none">🕵️</p>
        <h1 className="mt-6 text-[64px] font-black leading-none tracking-[-0.04em]">El impostor</h1>
        <p className="mt-8 text-2xl text-slate-500">Abrí tu enlace en el teléfono y tocá <b className="text-white">🎮 Juegos</b></p>
        {s.jugadores?.length > 0 && <p className="mx-auto mt-6 max-w-4xl text-xl text-slate-400">En la sala: {s.jugadores.map(j => j.nombre).join(' · ')}</p>}
        <div className="mx-auto mt-8 max-w-xl"><Marcador s={s} grande /></div>
      </div>
    )
  }
  return (
    <div className="mt-6 grid flex-1 items-center gap-10 lg:grid-cols-[1fr,1fr]">
      <div className="space-y-8 text-center">
        {s.fase === 'pistas' && <>
          <p className="text-3xl font-bold uppercase tracking-[0.18em] text-slate-500">Vuelta {s.vuelta} de {s.vueltas}</p>
          <p className="text-[88px] font-black leading-none tracking-[-0.04em]">Turno de {nombreDe(s, s.turno.id)}</p>
          {s.turno.restanMs != null ? <Reloj seg={seg} grande /> : <p className="text-4xl text-slate-400">✍️ Escribiendo su pista…</p>}
        </>}
        {s.fase === 'votacion' && <>
          <p className="text-[80px] font-black leading-none">¿Quién es el impostor?</p>
          <Reloj seg={seg} grande />
          <p className="text-4xl text-slate-400">{s.votaron.length} de {s.orden.length} votaron</p>
        </>}
        {s.fase === 'ultima' && <>
          <p className="text-[72px] font-black leading-none">¡Descubrieron a {nombreDe(s, revelar(s.impostor))}!</p>
          <p className="text-4xl text-slate-400">Última oportunidad: tiene que adivinar la palabra</p>
          <Reloj seg={seg} grande />
        </>}
        {s.fase === 'fin' && <Resultado s={s} grande />}
      </div>
      <div className="space-y-6">
        {s.pistas.length > 0 && <Pistas s={s} grande />}
        <Marcador s={s} grande />
      </div>
    </div>
  )
}
