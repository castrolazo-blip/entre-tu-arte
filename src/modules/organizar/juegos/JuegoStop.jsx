import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronRight, SkipForward } from 'lucide-react'
import { useRestante, nombreDe, Reloj } from './JuegoMarca.jsx'
import { empiezaCon } from './stop.js'

const claveLocal = (s, yoId) => `sno-stop-${s.partida}-${s.n}-${yoId}`

// Siguiente categoría vacía después de i (y si no hay, desde el principio). -1 = todo lleno.
function proxima(resp, i) {
  const n = resp.length
  for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (!resp[j]) return j }
  return -1
}

// Tabla de puntos (con lo ganado en la letra, si viene)
export function TablaStop({ s, yoId, grande = false }) {
  const filas = s.jugadores.map(j => ({ id: j.id, pts: s.puntos?.[j.id] || 0, mas: s.ganados?.[j.id] })).sort((a, b) => b.pts - a.pts)
  return (
    <section className={`rounded-3xl border border-slate-200 bg-white p-4 ${grande ? 'text-3xl' : 'text-[15px]'}`}>
      <ol className="space-y-1.5">
        {filas.map((f, i) => (
          <li key={f.id} className={`flex items-center justify-between gap-3 ${f.id === yoId ? 'font-black text-[color:var(--sno-acento-2)]' : ''}`}>
            <span>{['🥇', '🥈', '🥉'][i] || `${i + 1}.`} {nombreDe(s, f.id)}{f.id === yoId ? ' (vos)' : ''}</span>
            <span className="tabular-nums">{f.mas != null && <span className="mr-2 text-[0.8em] text-emerald-600">+{f.mas}</span>}{f.pts}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Letra({ letra, grande = false }) {
  return <span className={`grid shrink-0 place-items-center rounded-3xl bg-[#ffffff] font-black text-[#160a05] ${grande ? 'h-56 w-56 text-[150px]' : 'h-20 w-20 text-[54px]'}`}>{letra}</span>
}

const AvisoStop = ({ s, grande = false }) => s.stop && (
  <p className={`rounded-2xl bg-rose-600 text-center font-black text-[#ffffff] ${grande ? 'p-5 text-5xl' : 'p-3 text-[17px]'}`}>✋ ¡{s.stop.nombre}: Bachillerato Stop! Terminá ya</p>
)

// Escribir: una categoría a la vez, con «Paso» y «Siguiente»
function Escribir({ s, yoId, accion }) {
  const n = s.cats.length
  const [resp, setResp] = useState(() => {
    try { const r = JSON.parse(localStorage.getItem(claveLocal(s, yoId))); if (Array.isArray(r) && r.length === n) return r } catch { /* */ }
    return Array(n).fill('')
  })
  const [i, setI] = useState(() => resp.findIndex(x => !x))
  const [texto, setTexto] = useState('')
  const [stopEnviado, setStopEnviado] = useState(false)
  const entrada = useRef(null)
  const cerrado = s.fase !== 'escribir'
  const lleno = resp.every(Boolean)

  useEffect(() => { try { localStorage.setItem(claveLocal(s, yoId), JSON.stringify(resp)) } catch { /* */ } }, [resp, s.partida, s.n, yoId])
  // Al cerrarse el tiempo, se manda lo que haya (también lo que estaba a medio escribir)
  useEffect(() => {
    if (!cerrado) return
    const final = [...resp]; if (texto.trim() && i >= 0 && !final[i]) final[i] = texto.trim()
    accion('respuestas', { resp: final, final: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cerrado])
  useEffect(() => { if (!cerrado) entrada.current?.focus() }, [i, cerrado])

  function guardar(valor, mover) {
    const r = [...resp]; if (i >= 0) r[i] = valor
    setResp(r); setTexto('')
    accion('respuestas', { resp: r })
    setI(mover ? proxima(r, i) : i)
  }
  const siguiente = () => { if (texto.trim()) guardar(texto.trim(), true) }
  const paso = () => { if (i >= 0) guardar(resp[i] || '', true) }
  const editar = j => { setI(j); setTexto(resp[j] || '') }
  function stop() {
    if (!lleno || stopEnviado) return
    navigator.vibrate?.(80)
    setStopEnviado(true)
    accion('stop', { resp })
  }

  const seg = useRestante(s)
  const actual = i
  const malo = texto.trim() && !empiezaCon(texto.trim(), s.letra)

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Letra letra={s.letra} />
        <div className="min-w-0 flex-1">
          <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500">Letra {s.n} de {s.total}</p>
          <p className="text-[15px] text-slate-500">{resp.filter(Boolean).length} de {n} categorías</p>
        </div>
        {cerrado ? <span className="grid h-16 w-16 place-items-center rounded-full bg-slate-100 text-[26px]">⏱</span> : <Reloj seg={seg} />}
      </div>
      <AvisoStop s={s} />

      {cerrado ? (
        <p className="rounded-3xl border border-slate-200 bg-white p-6 text-center text-[22px] font-black">⏱ ¡Tiempo! Ahora viene la revisión</p>
      ) : actual >= 0 ? (
        <div className="rounded-3xl border-2 border-[color:var(--sno-acento)] bg-white p-5">
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-[color:var(--sno-acento-2)]">Categoría {actual + 1} de {n}</p>
          <p className="mt-1 text-[30px] font-black leading-tight">{s.cats[actual]}</p>
          <form onSubmit={e => { e.preventDefault(); siguiente() }} className="mt-3">
            <input ref={entrada} value={texto} onChange={e => setTexto(e.target.value.slice(0, 40))} placeholder={`Con ${s.letra}…`}
              autoCapitalize="words" autoComplete="off" autoCorrect="off" enterKeyHint="next"
              className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-[22px] font-bold outline-none focus:border-[color:var(--sno-acento)]" />
            {malo && <p className="mt-1.5 text-[13px] font-semibold text-rose-600">Ojo: no empieza con {s.letra}</p>}
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button type="button" onClick={paso} className="flex h-14 items-center justify-center gap-2 rounded-2xl border border-slate-200 text-[18px] font-bold text-slate-600"><SkipForward size={19} />Paso</button>
              <button type="submit" disabled={!texto.trim()} className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-[color:var(--sno-acento)] text-[18px] font-bold text-[#160a05] disabled:opacity-40">Siguiente<ChevronRight size={20} /></button>
            </div>
          </form>
        </div>
      ) : (
        <button onClick={stop} disabled={stopEnviado || !!s.stop}
          className="h-24 w-full rounded-3xl bg-rose-600 text-[30px] font-black uppercase leading-none tracking-[-0.02em] text-[#ffffff] shadow-[0_8px_30px_rgba(225,29,72,0.45)] transition active:scale-[0.97] disabled:opacity-50">
          {s.stop ? '✋ Ya dijeron Stop' : stopEnviado ? '¡Enviado!' : '✋ ¡Bachillerato Stop!'}
        </button>
      )}

      <div className="flex flex-wrap gap-1.5">
        {s.cats.map((c, j) => (
          <button key={j} onClick={() => !cerrado && editar(j)} disabled={cerrado}
            className={`rounded-full border px-3 py-1.5 text-[13px] font-semibold ${j === actual ? 'border-[color:var(--sno-acento)] text-[color:var(--sno-acento-2)]' : resp[j] ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-slate-200 text-slate-400'}`}>
            {resp[j] ? `✓ ${c}: ${resp[j]}` : c}
          </button>
        ))}
      </div>
      {lleno && !cerrado && <p className="text-center text-[13px] text-slate-500">¿Querés cambiar algo? Tocá la categoría.</p>}
    </div>
  )
}

// Cuenta regresiva de la votación (desde que llegó el estado)
function useCuenta(duda) {
  const fin = useMemo(() => (duda ? Date.now() + duda.restanMs : null), [duda])
  const [, tic] = useState(0)
  useEffect(() => { if (!fin) return; const t = setInterval(() => tic(x => x + 1), 250); return () => clearInterval(t) }, [fin])
  return fin ? Math.max(0, Math.ceil((fin - Date.now()) / 1000)) : 0
}

// ¿Vale esta palabra? Votan todos menos quien la escribió. Nadie sabe quién dudó ni quién votó qué.
function Duda({ s, yoId, accion, grande = false }) {
  const d = s.duda
  const seg = useCuenta(d)
  const [votos, setVotos] = useState({})
  if (!d) return null
  const mia = d.id === yoId
  const vota = !!yoId && !mia && s.jugadores.some(j => j.id === yoId) && !!accion
  const yaVote = votos[d.clave]
  return (
    <div className={`rounded-3xl border-2 border-[#f2b134] bg-[#2a2210] text-[#fbe7b5] ${grande ? 'p-8 text-center' : 'p-4'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className={`font-bold uppercase tracking-[0.14em] text-[#f2b134] ${grande ? 'text-2xl' : 'text-[12px]'}`}>🤔 Alguien tiene dudas</p>
          <p className={`mt-1 font-black ${grande ? 'text-6xl' : 'text-[24px]'}`}>¿Vale «{d.palabra}»?</p>
          <p className={`${grande ? 'text-2xl' : 'text-[13px]'} opacity-80`}>La escribió {d.nombre} · {s.cats[s.ci]} con {s.letra}</p>
        </div>
        <span className={`grid shrink-0 place-items-center rounded-full bg-[#f2b134] font-black tabular-nums text-[#160a05] ${grande ? 'h-24 w-24 text-5xl' : 'h-12 w-12 text-[20px]'}`}>{seg}</span>
      </div>
      {vota && !yaVote && (
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {[[true, '👍 Sí vale', 'bg-emerald-600'], [false, '👎 No vale', 'bg-rose-600']].map(([si, t, c]) => (
            <button key={t} onClick={() => { setVotos(v => ({ ...v, [d.clave]: si ? 'si' : 'no' })); accion('votar', { si }) }}
              className={`h-16 rounded-2xl text-[20px] font-black text-[#ffffff] ${c} transition active:scale-[0.97]`}>{t}</button>
          ))}
        </div>
      )}
      <p className={`mt-3 font-semibold ${grande ? 'text-3xl' : 'text-[14px]'}`}>
        {mia ? 'Tu palabra está en votación. ' : yaVote ? `✓ Votaste «${yaVote === 'si' ? 'sí vale' : 'no vale'}». ` : ''}{d.votaron} de {d.total} votaron
      </p>
    </div>
  )
}

const ETIQUETA = { vacia: 'Sin palabra', invalida: 'No empieza con la letra', repetida: 'Repetida' }

// Revisión: una categoría a la vez. El anfitrión toca 10, 5 o 0.
export function Revision({ s, yoId, anfitrion, accion, grande = false }) {
  const puedeDudar = !grande && !s.duda && (anfitrion || (accion && s.jugadores.some(j => j.id === yoId)))
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <Letra letra={s.letra} grande={grande} />
        <div className="min-w-0 flex-1">
          <p className={`font-bold uppercase tracking-[0.14em] text-slate-500 ${grande ? 'text-2xl' : 'text-[12px]'}`}>Revisión · categoría {s.ci + 1} de {s.cats.length}</p>
          <p className={`font-black leading-tight ${grande ? 'text-[80px]' : 'text-[30px]'}`}>{s.cats[s.ci]}</p>
        </div>
      </div>
      <Duda s={s} yoId={yoId} accion={accion} grande={grande} />
      <ul className="space-y-2">
        {s.filas.map(f => {
          const etiqueta = f.vacia ? ETIQUETA.vacia : f.invalida ? ETIQUETA.invalida : f.repetida ? ETIQUETA.repetida : ''
          return (
            <li key={f.id} className={`rounded-2xl border p-3 ${f.id === yoId ? 'border-[color:var(--sno-acento)]' : 'border-slate-200'} bg-white`}>
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className={`text-slate-500 ${grande ? 'text-2xl' : 'text-[13px]'}`}>{nombreDe(s, f.id)}{f.id === yoId ? ' (vos)' : ''}</p>
                  <p className={`truncate font-black ${grande ? 'text-5xl' : 'text-[22px]'} ${f.palabra ? '' : 'text-slate-400'}`}>{f.palabra || '—'}</p>
                  {etiqueta && <p className={`font-semibold ${f.repetida ? 'text-amber-600' : 'text-rose-500'} ${grande ? 'text-xl' : 'text-[12px]'}`}>{etiqueta}</p>}
                  {f.voto && <p className={`font-semibold ${f.voto.ok ? 'text-emerald-600' : 'text-rose-500'} ${grande ? 'text-xl' : 'text-[12px]'}`}>{f.voto.si === f.voto.no ? `🤝 Empate ${f.voto.si} a ${f.voto.no}: se queda` : f.voto.ok ? `✅ Aprobada ${f.voto.si} a ${f.voto.no}` : `❌ Rechazada ${f.voto.no} a ${f.voto.si}`}</p>}
                  {s.duda?.id === f.id && <p className={`font-semibold text-[#f2b134] ${grande ? 'text-xl' : 'text-[12px]'}`}>🤔 En votación…</p>}
                </div>
                {puedeDudar && f.palabra && f.id !== yoId && !f.voto && !f.vacia && (
                  <button onClick={() => (anfitrion ? anfitrion.dudar(f.id) : accion('dudar', { id: f.id }))} className="shrink-0 rounded-full border border-[#f2b134]/50 px-3 py-1.5 text-[13px] font-bold text-[#f2b134]">🤔 Dudar</button>
                )}
                {!anfitrion && <span className={`grid shrink-0 place-items-center rounded-2xl font-black ${f.pts === 10 ? 'bg-emerald-600 text-[#ffffff]' : f.pts === 5 ? 'bg-amber-500 text-[#160a05]' : 'bg-slate-100 text-slate-400'} ${grande ? 'h-24 w-24 text-5xl' : 'h-14 w-14 text-[24px]'}`}>{f.pts}</span>}
              </div>
              {anfitrion && (
                <div className="mt-2 grid grid-cols-[1fr,1fr,auto] gap-2">
                  {[[10, 'bg-emerald-600 text-[#ffffff]'], [5, 'bg-amber-500 text-[#160a05]']].map(([p, color]) => (
                    <button key={p} onClick={() => anfitrion.puntuar(f.id, p)} className={`h-14 rounded-2xl text-[26px] font-black transition ${f.pts === p ? `${color} ring-4 ring-[color:var(--sno-acento-fondo)]` : 'border border-slate-200 text-slate-400'}`}>{p}</button>
                  ))}
                  <button onClick={() => anfitrion.puntuar(f.id, 0)} className={`h-14 w-14 rounded-2xl text-[18px] font-black ${f.pts === 0 ? 'bg-slate-600 text-[#ffffff]' : 'border border-slate-200 text-slate-400'}`}>0</button>
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {anfitrion
        ? <button onClick={anfitrion.siguienteCategoria} disabled={!!s.duda} className="disabled:opacity-40 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[color:var(--sno-acento)] text-[17px] font-bold text-[#160a05]">{anfitrion.ultima ? 'Ver puntos de la letra' : `Siguiente: ${s.cats[s.ci + 1]}`}<ChevronRight size={20} /></button>
        : !grande && <p className="text-center text-[13px] text-slate-500">El administrador revisa y corrige los puntos.</p>}
    </div>
  )
}

// Vista del jugador (y del anfitrión cuando juega o revisa)
export default function PartidaStop({ s, yoId, accion, anfitrion }) {
  const juega = s.jugadores.some(j => j.id === yoId)
  const seg = useRestante(s)

  if (s.fase === 'escribir' || s.fase === 'cerrando') {
    if (juega) return <Escribir key={`${s.partida}-${s.n}`} s={s} yoId={yoId} accion={accion} />
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <Letra letra={s.letra} />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500">Letra {s.n} de {s.total}</p>
            <p className="text-[17px] font-bold">{s.fase === 'cerrando' ? '⏱ ¡Tiempo! Juntando respuestas…' : 'Todos escribiendo…'}</p>
          </div>
          {s.fase === 'escribir' && <Reloj seg={seg} />}
        </div>
        <AvisoStop s={s} />
        <p className="text-[14px] text-slate-500">{s.cats.join(' · ')}</p>
      </div>
    )
  }
  if (s.fase === 'revision') return <Revision s={s} yoId={yoId} anfitrion={anfitrion} accion={accion} />
  return (
    <div className="space-y-4">
      <p className="text-[28px] font-black">{s.fase === 'fin' ? '🏁 Resultados finales' : `Puntos de la letra ${s.letra}`}</p>
      <TablaStop s={s} yoId={yoId} />
      {anfitrion && s.fase === 'letra' && (
        <button onClick={anfitrion.siguienteLetra} className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[color:var(--sno-acento)] text-[17px] font-bold text-[#160a05]">
          {anfitrion.ultimaLetra ? 'Ver el resultado final' : 'Sacar la siguiente letra'}<ChevronRight size={20} />
        </button>
      )}
      {!anfitrion && s.fase === 'letra' && <p className="text-center text-[13px] text-slate-500">Esperá la siguiente letra…</p>}
    </div>
  )
}

export function TvStop({ s }) {
  const seg = useRestante(s)
  if (s.fase === 'config') {
    return (
      <div className="m-auto text-center">
        <p className="text-[110px] leading-none">✍️</p>
        <h1 className="mt-6 text-[64px] font-black leading-none tracking-[-0.04em]">Bachillerato Stop</h1>
        <p className="mx-auto mt-4 max-w-4xl text-[28px] font-bold text-[color:var(--sno-acento-2)]">{s.cats.join(' · ')}</p>
        <p className="mt-8 text-2xl text-slate-500">Abrí tu enlace en el teléfono y tocá <b className="text-white">🎮 Juegos</b></p>
        {s.jugadores?.length > 0 && <p className="mx-auto mt-6 max-w-4xl text-xl text-slate-400">En la sala: {s.jugadores.map(j => j.nombre).join(' · ')}</p>}
      </div>
    )
  }
  if (s.fase === 'escribir' || s.fase === 'cerrando') {
    return (
      <div className="m-auto w-full max-w-5xl space-y-8 text-center">
        <div className="flex items-center justify-center gap-10">
          <Letra letra={s.letra} grande />
          {s.fase === 'escribir' ? <Reloj seg={seg} grande /> : <p className="text-6xl font-black">⏱ ¡Tiempo!</p>}
        </div>
        <AvisoStop s={s} grande />
        <p className="text-3xl font-bold text-slate-400">{s.cats.join(' · ')}</p>
      </div>
    )
  }
  if (s.fase === 'revision') return <div className="mx-auto mt-6 w-full max-w-5xl"><Revision s={s} grande /></div>
  return (
    <div className="mx-auto mt-10 w-full max-w-3xl">
      <p className="mb-6 text-center text-6xl font-black">{s.fase === 'fin' ? '🏁 Resultados' : `Letra ${s.letra}`}</p>
      <TablaStop s={s} grande />
    </div>
  )
}
