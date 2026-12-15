import { useEffect, useRef } from 'react'
import { useRestante, nombreDe } from './JuegoMarca.jsx'

// Vibra solo si la persona ya tocó la pantalla (si no, el navegador lo bloquea)
const vibrar = p => { if (navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(p) }
const vivo = (s, id) => (s.vidas?.[id] ?? 0) > 0

// A quién se la puede pasar (igual que en el anfitrión)
export function candidatos(s, de) {
  const l = enPartida(s).map(j => j.id).filter(id => id !== de && vivo(s, id))
  const sinAnterior = l.filter(id => id !== s.anterior)
  return sinAnterior.length ? sinAnterior : l
}

// Tictac: más rápido mientras más rato tenés la papa. Usa el audio del navegador (si está permitido).
let ctx = null
function audio() {
  try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume() } catch { ctx = null }
  return ctx
}
function pitido(frec, dur, vol = 0.15, tipo = 'square') {
  const a = audio()
  if (!a) return
  try {
    const o = a.createOscillator(), gan = a.createGain()
    o.type = tipo; o.frequency.value = frec
    gan.gain.setValueAtTime(vol, a.currentTime)
    gan.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur)
    o.connect(gan).connect(a.destination)
    o.start(); o.stop(a.currentTime + dur)
  } catch { /* sin audio */ }
}
export function explosion() {
  const a = audio()
  if (!a) return
  try {
    const n = a.sampleRate * 0.8, buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2)
    const src = a.createBufferSource(), gan = a.createGain()
    src.buffer = buf; gan.gain.value = 0.6
    src.connect(gan).connect(a.destination); src.start()
  } catch { /* sin audio */ }
}

function useTictac(activo, seg) {
  const segRef = useRef(seg)
  segRef.current = seg
  useEffect(() => {
    if (!activo) return
    let t
    const tic = () => { pitido(segRef.current <= 3 ? 1400 : 900, 0.05); t = setTimeout(tic, 140 + segRef.current * 80) }
    tic()
    return () => clearTimeout(t)
  }, [activo])
}

// Modo pelota: tictac que se acelera con el tiempo de la ronda (no revela la mecha, que es al azar)
export function useTictacRonda(activo, s) {
  const inicio = useRef(0)
  useEffect(() => { inicio.current = Date.now() - (s.desde || 0) }, [s.ronda, s.desde])
  useEffect(() => {
    if (!activo) return
    let t
    const tic = () => {
      const seg = (Date.now() - inicio.current) / 1000
      pitido(seg > 20 ? 1400 : 900, 0.05)
      t = setTimeout(tic, Math.max(160, 650 - seg * 18))
    }
    tic()
    return () => clearTimeout(t)
  }, [activo])
}

// Quiénes juegan esta partida (los que tienen vidas asignadas)
const enPartida = s => s.jugadores.filter(j => s.vidas && j.id in s.vidas)

// Vidas de todos (la papa al lado de quien la tiene)
export function Vidas({ s, yoId, grande = false }) {
  const orden = enPartida(s).sort((a, b) => (s.vidas?.[b.id] ?? 0) - (s.vidas?.[a.id] ?? 0))
  return (
    <div className={`grid gap-2 ${grande ? 'grid-cols-2 xl:grid-cols-3' : 'grid-cols-2'}`}>
      {orden.map(j => {
        const v = s.vidas?.[j.id] ?? 0
        const tiene = s.fase === 'jugando' && s.tiene === j.id
        return (
          <div key={j.id} className={`rounded-2xl border-2 px-3 py-2 ${tiene ? 'border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)]' : 'border-slate-200'} ${v ? '' : 'opacity-40'}`}>
            <p className={`truncate font-bold ${grande ? 'text-3xl' : 'text-[15px]'}`}>{tiene ? '🥔 ' : v ? '' : '💀 '}{j.nombre}{j.id === yoId ? ' (vos)' : ''}</p>
            <p className={`tracking-[0.1em] ${grande ? 'text-2xl' : 'text-[13px]'}`}>{'❤️'.repeat(v)}{'🤍'.repeat(Math.max(0, s.vidasIni - v))}</p>
          </div>
        )
      })}
    </div>
  )
}

// Orden final: ganador y luego del último eliminado al primero
export function Final({ s, yoId, grande = false }) {
  const filas = [s.ganador, ...[...s.fuera].reverse()].filter((id, i, l) => id && l.indexOf(id) === i)
  const medalla = ['🥇', '🥈', '🥉']
  return (
    <section className={`rounded-3xl border border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)] p-5 ${grande ? 'text-3xl' : 'text-[17px]'}`}>
      <p className={`font-black ${grande ? 'text-5xl' : 'text-[24px]'}`}>🏁 Resultados</p>
      <ol className="mt-3 space-y-1.5">
        {filas.map((id, i) => (
          <li key={id} className={`flex gap-2 ${id === yoId ? 'font-black text-[color:var(--sno-acento-2)]' : ''}`}>
            <span className="w-8 shrink-0">{medalla[i] || `${i + 1}.`}</span>
            <span>{nombreDe(s, id)}{id === yoId ? ' (vos)' : ''}{i === 0 ? ' · sobrevivió' : ''}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

// Vista del jugador (y del anfitrión)
export default function PartidaPapa({ s, yoId, accion, sonar = false, onQuien }) {
  const seg = useRestante(s)
  const pelota = s.modo === 'pelota'
  const tengo = !pelota && s.fase === 'jugando' && s.tiene === yoId
  const juego = !!s.vidas && yoId in s.vidas
  const sigo = juego && vivo(s, yoId)
  useTictac(tengo, seg)
  useTictacRonda(pelota && sonar && s.fase === 'jugando', s)
  // Con pelota, el teléfono del organizador hace el ¡BOOM!
  const quien = useRef(null)
  useEffect(() => {
    if (pelota && sonar && s.fase === 'quien' && quien.current !== s.ronda) { quien.current = s.ronda; explosion(); vibrar([400, 100, 400]) }
  })

  // Vibra al recibir la papa y al explotar
  const previo = useRef({ pases: null, boom: null })
  useEffect(() => {
    if (tengo && previo.current.pases !== s.pases) vibrar(120)
    if (s.boom && previo.current.boom !== s.boom.t) {
      if (s.boom.id === yoId) { vibrar([400, 100, 400]); explosion() }
      else pitido(200, 0.3, 0.1, 'sine')
    }
    previo.current = { pases: s.pases, boom: s.boom?.t || null }
  })

  if (s.fase === 'fin') return <div className="space-y-4"><Final s={s} yoId={yoId} /><Vidas s={s} yoId={yoId} /></div>

  return (
    <div className="space-y-4">
      <p className="text-[12px] font-bold uppercase tracking-[0.14em] text-slate-500">Ronda {s.ronda}</p>
      {s.fase === 'quien' ? (
        <div className="rounded-3xl bg-gradient-to-br from-[#7a1525] to-[#2b0810] p-6 text-center text-[#ffffff]">
          <p className="text-[72px] leading-none">💥</p>
          <p className="mt-2 text-[34px] font-black leading-tight">¡BOOM!</p>
          <p className="mt-1 text-[20px] font-bold">¿Quién tenía la pelota?</p>
          {onQuien ? (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {enPartida(s).filter(j => vivo(s, j.id)).map(j => (
                <button key={j.id} onClick={() => onQuien(j.id)} className="min-h-[56px] rounded-2xl bg-[#ffffff] px-3 text-[18px] font-black text-[#160a05] transition active:scale-95">{j.nombre}</button>
              ))}
            </div>
          ) : <p className="mt-3 text-[14px] opacity-80">¡Que nadie la suelte! El organizador marca quién la tenía…</p>}
        </div>
      ) : pelota && s.fase === 'jugando' ? (
        <div className="rounded-3xl bg-gradient-to-br from-[#e8673c] to-[#f2b134] p-6 text-center text-[#160a05] shadow-[0_10px_40px_rgba(232,103,60,0.5)]">
          <p className="animate-bounce text-[64px] leading-none">🏐</p>
          <p className="mt-1 text-[26px] font-black leading-tight">¡Pasen la pelota!</p>
          <p className="mt-4 text-[13px] font-bold uppercase tracking-[0.14em]">Antes de pasarla, decí</p>
          <p className="text-[32px] font-black leading-tight">{s.categoria}</p>
          <p className="mt-3 text-[13px] font-semibold opacity-80">{juego && !sigo ? '💀 Quedaste fuera. ¡A mirar!' : 'Nadie sabe cuándo explota…'}</p>
        </div>
      ) : s.fase === 'boom' ? (
        <div className="rounded-3xl bg-gradient-to-br from-[#7a1525] to-[#2b0810] p-6 text-center text-[#ffffff]">
          <p className="text-[72px] leading-none">💥</p>
          <p className="mt-2 text-[34px] font-black leading-tight">¡BOOM!</p>
          <p className="mt-1 text-[20px] font-bold">{s.boom.id === yoId ? 'Te explotó a vos' : `Le explotó a ${nombreDe(s, s.boom.id)}`}</p>
          <p className="mt-1 text-[15px] opacity-80">{s.boom.sale ? 'Se quedó sin vidas y sale del juego.' : 'Pierde una vida.'}</p>
          {s.boom.reto && <p className="mt-4 rounded-2xl bg-[#ffffff22] p-3 text-[18px] font-bold">🎭 Reto: {s.boom.reto}</p>}
          <p className="mt-4 text-[13px] opacity-70">{s.boom.reto ? 'Cuando cumpla el reto, el organizador inicia la siguiente ronda.' : 'Esperando que el organizador inicie la siguiente ronda…'}</p>
        </div>
      ) : tengo ? (
        <div className="rounded-3xl bg-gradient-to-br from-[#e8673c] to-[#f2b134] p-5 text-[#160a05] shadow-[0_10px_40px_rgba(232,103,60,0.5)]">
          <div className="flex items-center gap-3">
            <span className="animate-bounce text-[64px] leading-none">🥔</span>
            <div className="min-w-0 flex-1">
              <p className="text-[28px] font-black leading-tight">¡Tenés la papa!</p>
              <p className="text-[14px] font-semibold">Se te va sola en {seg} s</p>
            </div>
          </div>
          <p className="mt-4 text-[13px] font-bold uppercase tracking-[0.14em]">Decí en voz alta</p>
          <p className="text-[30px] font-black leading-tight">{s.categoria}</p>
          <p className="mt-4 text-[13px] font-bold uppercase tracking-[0.14em]">…y pasásela a</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {candidatos(s, yoId).map(id => (
              <button key={id} onClick={() => { audio(); accion('pasar', { a: id }) }}
                className="min-h-[56px] rounded-2xl bg-[#160a05] px-3 text-[18px] font-black text-[#ffffff] transition active:scale-95">{nombreDe(s, id)}</button>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 text-center" onClick={audio}>
          <p className="text-[56px] leading-none">🥔</p>
          <p className="mt-2 text-[22px] font-black">La tiene {nombreDe(s, s.tiene)}</p>
          <p className="mt-3 text-[13px] font-bold uppercase tracking-[0.14em] text-slate-500">Categoría</p>
          <p className="text-[24px] font-black leading-tight text-[color:var(--sno-acento-2)]">{s.categoria}</p>
          <p className="mt-3 text-[14px] text-slate-500">
            {!juego ? 'Estás mirando.' : sigo ? 'Atento: si te llega, decí algo de la categoría y pasala rápido.' : '💀 Quedaste fuera. ¡Seguí mirando!'}
          </p>
        </div>
      )}
      <Vidas s={s} yoId={yoId} />
      {s.retos && s.fase === 'jugando' && <p className="text-center text-[12px] text-slate-400">🎭 Al que le explota le toca un reto.</p>}
    </div>
  )
}

export function TvPapa({ s, sonido = false }) {
  useTictacRonda(s.modo === 'pelota' && sonido && s.fase === 'jugando', s)
  const quien = useRef(null)
  useEffect(() => {
    if (s.modo === 'pelota' && sonido && s.fase === 'quien' && quien.current !== s.ronda) { quien.current = s.ronda; explosion() }
  })
  if (s.fase === 'config') {
    return (
      <div className="m-auto text-center">
        <p className="text-[110px] leading-none">🥔</p>
        <h1 className="mt-6 text-[64px] font-black leading-none tracking-[-0.04em]">Papa caliente</h1>
        <p className="mt-3 text-[30px] font-bold text-[color:var(--sno-acento-2)]">{s.modo === 'pelota' ? '🏐 Con pelota · ' : '📱 Con celulares · '}{s.vidasIni} {s.vidasIni === 1 ? 'vida' : 'vidas'} · {s.retos ? 'con reto' : 'sin reto'}</p>
        <p className="mt-8 text-2xl text-slate-500">Abrí tu enlace en el teléfono y tocá <b className="text-white">🎮 Juegos</b></p>
        {s.jugadores?.length > 0 && <p className="mx-auto mt-6 max-w-4xl text-xl text-slate-400">En la sala: {s.jugadores.map(j => j.nombre).join(' · ')}</p>}
      </div>
    )
  }
  if (s.fase === 'fin') return <div className="mx-auto mt-10 w-full max-w-3xl"><Final s={s} grande /></div>
  return (
    <div className="mt-6 grid flex-1 items-center gap-10 lg:grid-cols-[1.2fr,1fr]">
      <div className="text-center">
        <p className="text-2xl font-bold uppercase tracking-[0.16em] text-slate-500">Ronda {s.ronda}</p>
        {s.fase === 'quien' ? <>
          <p className="mt-4 text-[160px] leading-none">💥</p>
          <p className="mt-2 text-[80px] font-black leading-none">¡BOOM!</p>
          <p className="mt-4 text-5xl font-bold">¿Quién tenía la pelota?</p>
        </> : s.modo === 'pelota' && s.fase === 'jugando' ? <>
          <p className="mt-14 animate-bounce text-[160px] leading-none">🏐</p>
          <p className="mt-2 text-[64px] font-black leading-none tracking-[-0.03em]">¡Pasen la pelota!</p>
          <p className="mt-8 text-3xl font-bold uppercase tracking-[0.14em] text-slate-500">Antes de pasarla, decí…</p>
          <p className="text-[64px] font-black leading-tight text-[color:var(--sno-acento-2)]">{s.categoria}</p>
        </> : s.fase === 'boom' ? <>
          <p className="mt-4 text-[160px] leading-none">💥</p>
          <p className="mt-2 text-[80px] font-black leading-none">¡BOOM!</p>
          <p className="mt-4 text-5xl font-bold">Le explotó a {nombreDe(s, s.boom.id)}</p>
          {s.boom.reto && <p className="mx-auto mt-8 max-w-3xl rounded-3xl bg-white/10 p-6 text-4xl font-bold">🎭 {s.boom.reto}</p>}
        </> : <>
          <p className="mt-14 animate-bounce text-[160px] leading-none">🥔</p>
          <p className="mt-2 text-[72px] font-black leading-none tracking-[-0.03em]">{nombreDe(s, s.tiene)}</p>
          <p className="mt-8 text-3xl font-bold uppercase tracking-[0.14em] text-slate-500">Decí…</p>
          <p className="text-[64px] font-black leading-tight text-[color:var(--sno-acento-2)]">{s.categoria}</p>
        </>}
      </div>
      <Vidas s={s} grande />
    </div>
  )
}
