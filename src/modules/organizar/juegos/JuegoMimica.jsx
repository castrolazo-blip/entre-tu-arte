import { useRestante, nombreDe, Reloj } from './JuegoMarca.jsx'
import { RONDAS_MIMICA, SEG_PALABRA, puntosPalabra, EQUIPOS } from './mimica.js'

const equipoDe = (s, id) => (s.equipos?.A?.includes(id) ? 'A' : s.equipos?.B?.includes(id) ? 'B' : null)

// Marcador de los dos equipos
export function Marcador({ s, grande = false }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {['A', 'B'].map(eq => (
        <div key={eq} className={`rounded-2xl border-2 p-3 text-center ${s.actual?.eq === eq && s.fase !== 'fin' ? '' : 'opacity-80'}`} style={{ borderColor: EQUIPOS[eq].color }}>
          <p className={`font-bold ${grande ? 'text-3xl' : 'text-[14px]'}`}>{EQUIPOS[eq].emoji} {EQUIPOS[eq].nombre}</p>
          <p className={`font-black tabular-nums ${grande ? 'text-[80px] leading-none' : 'text-[34px] leading-tight'}`}>{s.puntos?.[eq] || 0}</p>
        </div>
      ))}
    </div>
  )
}

// Integrantes de cada equipo y los jueces
export function Equipos({ s, yoId, grande = false }) {
  if (!s.equipos) return null
  return (
    <div className={`grid grid-cols-2 gap-2 ${grande ? 'text-2xl' : 'text-[13px]'}`}>
      {['A', 'B'].map(eq => (
        <div key={eq} className="rounded-2xl border border-slate-200 p-3">
          <p className="font-bold" style={{ color: EQUIPOS[eq].color }}>{EQUIPOS[eq].emoji} {EQUIPOS[eq].nombre}</p>
          <ul className="mt-1 space-y-0.5">
            {s.equipos[eq].map(id => <li key={id} className={id === yoId ? 'font-black' : ''}>{nombreDe(s, id)}{id === yoId ? ' (vos)' : ''}{s.jueces?.[eq] === id ? ' ⚖️' : ''}</li>)}
          </ul>
        </div>
      ))}
      {s.juez && <p className="col-span-2 text-center text-slate-500">⚖️ Juez de todos: <b>{nombreDe(s, s.juez)}</b>{s.juez === yoId ? ' (vos)' : ''}</p>}
    </div>
  )
}

// Pantalla apenas se sortean los equipos: todos ven quién quedó en cada uno
export function EquiposSorteados({ s, yoId, grande = false }) {
  const miEq = equipoDe(s, yoId)
  return (
    <div className={`space-y-4 ${grande ? 'mx-auto mt-8 w-full max-w-5xl' : ''}`}>
      <p className={`text-center font-black ${grande ? 'text-6xl' : 'text-[28px]'}`}>🎲 ¡Equipos listos!</p>
      {yoId && <p className={`text-center font-bold ${grande ? 'text-3xl' : 'text-[17px]'}`} style={{ color: miEq ? EQUIPOS[miEq].color : '#f2b134' }}>
        {miEq ? `Sos del ${EQUIPOS[miEq].emoji} ${EQUIPOS[miEq].nombre}${s.jueces?.[miEq] === yoId ? ' y sos su juez ⚖️' : ''}` : s.juez === yoId ? '⚖️ Sos el juez de todos' : ''}</p>}
      <Equipos s={s} yoId={yoId} grande={grande || undefined} />
      <p className={`text-center text-slate-500 ${grande ? 'text-2xl' : 'text-[13px]'}`}>{s.juez ? 'El juez de todos revisa cada turno.' : '⚖️ = juez de su equipo: revisa los turnos del otro equipo.'} En cuanto el organizador toque «¡A jugar!» empieza el primer turno.</p>
    </div>
  )
}

// Una carta: boca abajo, destapada (adivinada) o perdida. «ver» = quien puede leerla aunque esté tapada
function Carta({ w, ver, actual, grande }) {
  const abierta = w.estado === 'ok' || ver
  const tono = w.estado === 'ok' ? 'bg-[#0f9f6e] text-[#ffffff]' : w.estado === 'perdida' ? 'bg-[#3a1418] text-[#ff9aa0]' : abierta ? 'bg-[#ffffff] text-[#160a05]' : 'bg-gradient-to-br from-[#e8673c] to-[#a63c17] text-[#160a05]'
  return (
    <div className={`relative flex flex-col items-center justify-center rounded-2xl p-2 text-center font-black transition ${tono} ${actual ? 'ring-4 ring-[#f2b134]' : ''} ${grande ? 'min-h-[180px] text-4xl' : 'min-h-[92px] text-[17px]'}`}>
      <span className={`absolute right-2 top-1.5 font-bold opacity-70 ${grande ? 'text-xl' : 'text-[11px]'}`}>{w.dif ? '★★ 2' : '★ 1'}</span>
      {abierta ? <span className="leading-tight">{w.p}</span> : w.estado === 'perdida' ? <span className={grande ? 'text-6xl' : 'text-3xl'}>✗</span> : <span className={grande ? 'text-6xl' : 'text-3xl'}>🎭</span>}
      {w.estado === 'ok' && <span className={grande ? 'mt-2 text-2xl' : 'text-[12px]'}>✓ +{puntosPalabra(w)}</span>}
      {w.estado === 'perdida' && abierta && <span className={grande ? 'mt-2 text-2xl' : 'text-[12px]'}>✗ no</span>}
    </div>
  )
}

function Cartas({ s, ver, grande = false }) {
  return (
    <div className={`grid gap-2 ${grande ? 'grid-cols-4' : 'grid-cols-2'}`}>
      {s.palabras.map((w, i) => <Carta key={i} w={w} ver={ver} actual={s.fase === 'actuando' && i === s.k} grande={grande} />)}
    </div>
  )
}

const textoRonda = s => RONDAS_MIMICA[(s.actual?.ronda || 1) - 1]?.texto

// Vista de cada jugador (y del organizador)
export default function PartidaMimica({ s, yoId, accion, director = false }) {
  const seg = useRestante(s)
  const t = s.actual
  const soyActor = t && t.actor === yoId
  const soyJuez = !!yoId && s.juezTurno === yoId
  const juzgo = soyJuez || director
  const miEq = equipoDe(s, yoId)
  const w = s.palabras[s.k]

  if (s.fase === 'equipos') return <EquiposSorteados s={s} yoId={yoId} />
  if (s.fase === 'fin') {
    const { A, B } = s.puntos
    const gana = A === B ? null : A > B ? 'A' : 'B'
    const porJugador = {}
    for (const h of s.historial) porJugador[h.actor] = (porJugador[h.actor] || 0) + h.pts
    return (
      <div className="space-y-4">
        <p className="text-[28px] font-black">🏁 {gana ? `¡Ganó el ${EQUIPOS[gana].nombre}! ${EQUIPOS[gana].emoji}` : '¡Empate! 🤝'}</p>
        <Marcador s={s} />
        <section className="rounded-3xl border border-slate-200 bg-white p-4 text-[15px]">
          <p className="font-bold">Puntos que logró cada quien</p>
          <ol className="mt-2 space-y-1">
            {Object.entries(porJugador).sort((a, b) => b[1] - a[1]).map(([id, p]) => (
              <li key={id} className="flex justify-between"><span>{EQUIPOS[equipoDe(s, id)]?.emoji} {nombreDe(s, id)}{id === yoId ? ' (vos)' : ''}</span><b className="tabular-nums">{p}</b></li>
            ))}
          </ol>
        </section>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Marcador s={s} />
      <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500">Turno {s.i + 1} de {s.total} · Ronda {t?.ronda}: {textoRonda(s)}</p>

      {s.fase === 'listo' && t && (
        <div className="rounded-3xl border-2 p-5 text-center" style={{ borderColor: EQUIPOS[t.eq].color }}>
          <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-slate-500">Le toca a</p>
          <p className="text-[30px] font-black leading-tight">{soyActor ? '¡Vos!' : nombreDe(s, t.actor)}</p>
          <p className="font-bold" style={{ color: EQUIPOS[t.eq].color }}>{EQUIPOS[t.eq].emoji} {EQUIPOS[t.eq].nombre}</p>
          {soyActor ? <>
            <p className="mt-3 text-[15px] text-slate-500">Vas a ver una palabra a la vez: actuala sin hablar. Cuando tu equipo la adivine, tocá «¡La adivinaron!». Tenés {SEG_PALABRA} s por palabra.</p>
            <button onClick={() => accion('empezar')} className="mt-4 h-16 w-full rounded-3xl bg-[color:var(--sno-acento)] text-[24px] font-black text-[#160a05] shadow-[0_8px_30px_rgba(232,103,60,0.45)] active:scale-[0.97]">🎭 ¡Empezar mi turno!</button>
          </> : <p className="mt-3 text-[15px] text-slate-500">
            {soyJuez ? '⚖️ Vos sos el juez de este turno: vas a ver las palabras para revisar que se adivinen bien.' : miEq === t.eq ? '¡Atentos! Ustedes adivinan.' : miEq ? 'Le toca al otro equipo. Mirá y no soplés 🤐' : 'Esperando que empiece…'}
          </p>}
        </div>
      )}

      {s.fase === 'actuando' && w && (soyActor ? (
        <div className="rounded-3xl bg-gradient-to-br from-[#e8673c] to-[#f2b134] p-5 text-center text-[#160a05]">
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-bold">Palabra {s.k + 1} de {s.palabras.length} · {w.dif ? 'difícil (2)' : 'fácil (1)'}</span>
            <Reloj seg={seg} />
          </div>
          <p className="my-6 text-[44px] font-black leading-tight [text-wrap:balance]">{w.p}</p>
          <button onClick={() => accion('acierto', { k: s.k })} className="h-16 w-full rounded-3xl bg-[#160a05] text-[24px] font-black text-[#ffffff] active:scale-[0.97]">✅ ¡La adivinaron!</button>
          <p className="mt-2 text-[13px] font-semibold">Sin hablar ni señalar cosas 🤫</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center gap-4">
            <Reloj seg={seg} />
            <div className="min-w-0 flex-1">
              <p className="text-[22px] font-black leading-tight">Actúa {nombreDe(s, t.actor)}</p>
              <p className="text-[14px] text-slate-500">{juzgo ? '⚖️ Vos ves las palabras: no las soplés.' : miEq === t.eq ? '¡Adivinen! Las cartas se destapan cuando aciertan.' : 'Las cartas se destapan cuando aciertan.'}</p>
            </div>
          </div>
          <Cartas s={s} ver={juzgo} />
        </div>
      ))}

      {s.fase === 'revision' && t && (
        <div className="space-y-3">
          <p className="text-[20px] font-black">⚖️ Revisión del turno de {nombreDe(s, t.actor)}</p>
          {juzgo ? <>
            <p className="text-[14px] text-slate-500">¿Se adivinó bien cada palabra? Tocá para corregir y después confirmá.</p>
            <div className="space-y-2">
              {s.palabras.map((x, idx) => (
                <div key={idx} className="flex items-center gap-2 rounded-2xl border border-slate-200 p-2 pl-3">
                  <span className="min-w-0 flex-1 font-bold">{x.p} <span className="text-[12px] font-semibold text-slate-500">{x.dif ? '★★ 2' : '★ 1'}</span></span>
                  <button onClick={() => accion('marcar', { idx, ok: true })} className={`h-10 rounded-xl px-3 text-[14px] font-bold ${x.estado === 'ok' ? 'bg-[#0f9f6e] text-[#ffffff]' : 'border border-slate-200 text-slate-500'}`}>✓ Vale</button>
                  <button onClick={() => accion('marcar', { idx, ok: false })} className={`h-10 rounded-xl px-3 text-[14px] font-bold ${x.estado !== 'ok' ? 'bg-rose-600 text-[#ffffff]' : 'border border-slate-200 text-slate-500'}`}>✗ No</button>
                </div>
              ))}
            </div>
            <button onClick={() => accion('confirmar')} className="h-14 w-full rounded-3xl bg-[color:var(--sno-acento)] text-[18px] font-black text-[#160a05]">Confirmar: +{s.palabras.filter(x => x.estado === 'ok').reduce((n, x) => n + puntosPalabra(x), 0)} para {EQUIPOS[t.eq].emoji} {EQUIPOS[t.eq].nombre}</button>
          </> : <>
            <Cartas s={s} ver />
            <p className="text-center text-[14px] text-slate-500">El juez ({nombreDe(s, s.juezTurno)}) está revisando…</p>
          </>}
        </div>
      )}

      <Equipos s={s} yoId={yoId} />
    </div>
  )
}

export function TvMimica({ s }) {
  const seg = useRestante(s)
  const t = s.actual
  if (s.fase === 'config') {
    return (
      <div className="m-auto text-center">
        <p className="text-[110px] leading-none">🎭</p>
        <h1 className="mt-6 text-[64px] font-black leading-none tracking-[-0.04em]">Mimos y muecas</h1>
        <p className="mt-3 text-[30px] font-bold text-[color:var(--sno-acento-2)]">{EQUIPOS.A.emoji} Rojo contra {EQUIPOS.B.emoji} Azul</p>
        <p className="mt-8 text-2xl text-slate-500">Abrí tu enlace en el teléfono y tocá <b className="text-white">🎮 Juegos</b></p>
        {s.jugadores?.length > 0 && <p className="mx-auto mt-6 max-w-4xl text-xl text-slate-400">En la sala: {s.jugadores.map(j => j.nombre).join(' · ')}</p>}
      </div>
    )
  }
  if (s.fase === 'equipos') return <EquiposSorteados s={s} grande />
  if (s.fase === 'fin') {
    const { A, B } = s.puntos
    const gana = A === B ? null : A > B ? 'A' : 'B'
    return (
      <div className="mx-auto mt-10 w-full max-w-4xl space-y-8 text-center">
        <p className="text-6xl font-black">🏁 {gana ? `¡Ganó el ${EQUIPOS[gana].nombre}! ${EQUIPOS[gana].emoji}` : '¡Empate! 🤝'}</p>
        <Marcador s={s} grande />
      </div>
    )
  }
  return (
    <div className="mt-6 flex flex-1 flex-col gap-8">
      <div className="grid grid-cols-[1fr,auto,1fr] items-center gap-6">
        <div className="col-span-3"><Marcador s={s} grande /></div>
      </div>
      <div className="flex items-center justify-center gap-8 text-center">
        {s.fase === 'actuando' && <Reloj seg={seg} grande />}
        <div>
          <p className="text-2xl font-bold uppercase tracking-[0.16em] text-slate-500">Turno {s.i + 1} de {s.total} · {textoRonda(s)}</p>
          <p className="text-[64px] font-black leading-none" style={{ color: t ? EQUIPOS[t.eq].color : undefined }}>
            {s.fase === 'listo' ? `Prepárate, ${nombreDe(s, t.actor)}` : s.fase === 'revision' ? '⚖️ El juez revisa…' : `Actúa ${nombreDe(s, t.actor)}`}
          </p>
        </div>
      </div>
      {s.palabras.length > 0 && <Cartas s={s} ver={s.fase === 'revision'} grande />}
    </div>
  )
}
