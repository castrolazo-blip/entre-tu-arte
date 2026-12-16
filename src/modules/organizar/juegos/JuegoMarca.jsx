import { useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { X, Lightbulb, Pause, Play } from 'lucide-react'
import { categoria, revelar, TIPOS } from './marcas.js'

// Segundos que le quedan al turno. El anfitrión manda cuántos milisegundos faltaban;
// cada pantalla cuenta desde que le llegó (así no importa si los relojes no coinciden).
export function useRestante(s) {
  const fin = useMemo(() => (s?.turno && !s.pausa && s.turno.restanMs != null ? Date.now() + s.turno.restanMs : null), [s])
  const [, tic] = useState(0)
  useEffect(() => {
    if (!fin) return
    const t = setInterval(() => tic(x => x + 1), 250)
    return () => clearInterval(t)
  }, [fin])
  if (!s?.turno) return 0
  if (s.pausa) return Math.ceil(s.turno.restanMs / 1000)
  return Math.max(0, Math.ceil((fin - Date.now()) / 1000))
}

export const nombreDe = (s, id) => s.jugadores?.find(j => j.id === id)?.nombre || '¿?'

// Guía para preguntar: todos los tipos de marca, SIN decir cuál es. El dueño del turno los va tachando
// (❌ no es) o marcando (✅ sí es) según le contestan; todos y la TV ven cómo va.
export function GuiaTipos({ s, id, yoId, accion, grande = false }) {
  if (s.pistaTipo === false || !id) return null
  const mia = s.guia?.[id] || {}
  const puedo = id === yoId && accion && s.fase === 'jugando'
  return (
    <div className={grande ? 'text-center' : 'mt-3'}>
      <p className={`font-bold text-slate-500 ${grande ? 'mb-3 text-xl' : 'mb-1.5 text-[12px]'}`}>
        {puedo ? '¿Qué soy? Preguntá y tocá: ❌ no · ✅ sí' : `Guía de ${nombreDe(s, id)}: ¿qué tipo de marca es?`}
      </p>
      <div className={`flex flex-wrap gap-1.5 ${grande ? 'justify-center gap-2' : ''}`}>
        {TIPOS.map(t => {
          const e = mia[t.id]
          const cls = e === 'si' ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300' : e === 'no' ? 'border-slate-200 text-slate-500 line-through opacity-60' : 'border-slate-200 text-slate-200'
          const cont = <>{e === 'si' ? '✅' : e === 'no' ? '❌' : t.emoji} {t.corto}</>
          const base = `inline-flex items-center gap-1 rounded-full border font-semibold ${cls} ${grande ? 'px-4 py-1.5 text-xl' : 'px-2.5 py-1 text-[13px]'}`
          return puedo
            ? <button key={t.id} onClick={() => accion('guia', { id: t.id })} className={base}>{cont}</button>
            : <span key={t.id} className={base}>{cont}</span>
        })}
      </div>
    </div>
  )
}

// Reloj del turno
export function Reloj({ seg, grande = false }) {
  const urgente = seg <= 5
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-full font-black tabular-nums ${urgente ? 'bg-rose-600 text-white' : 'bg-[color:var(--sno-acento)] text-[#160a05]'} ${grande ? 'h-40 w-40 text-[72px]' : 'h-16 w-16 text-[28px]'}`}>{seg}</span>
  )
}

// Pista en curso: quién la contesta y qué pregunta. A quien contesta le recordamos la marca.
export function TarjetaPista({ s, yoId, grande = false }) {
  const p = s.pista
  if (!p || p.para !== s.turno?.id || s.fase !== 'jugando') return null
  const contesto = p.de === yoId
  return (
    <div className={`rounded-3xl border-2 border-[#f2b134] bg-[#2a2210] p-5 text-[#fbe7b5] ${grande ? 'text-center' : ''}`}>
      <p className={`flex items-center gap-2 font-bold uppercase tracking-[0.14em] text-[#f2b134] ${grande ? 'justify-center text-2xl' : 'text-[12px]'}`}><Lightbulb size={grande ? 28 : 16} />Pista para {nombreDe(s, p.para)}</p>
      <p className={`mt-2 font-bold ${grande ? 'text-5xl' : 'text-[20px]'}`}>{contesto ? 'Te toca contestar a vos:' : `Contesta ${nombreDe(s, p.de)}:`}</p>
      <p className={`mt-1 font-semibold ${grande ? 'text-4xl' : 'text-[17px]'}`}>{p.pregunta}</p>
      {p.respuesta && <p className={`mt-3 rounded-2xl bg-black/30 p-3 font-bold text-white ${grande ? 'text-4xl' : 'text-[17px]'}`}>🤖 {p.respuesta}</p>}
      {contesto && <p className="mt-3 rounded-2xl bg-black/30 p-3 text-[15px]">Su marca es <b className="text-[18px] text-white">{revelar(s.marcas[p.para])}</b>. ¡No la digás!</p>}
    </div>
  )
}

// Vista de juego para cualquier jugador (también el anfitrión cuando juega).
// accion(tipo, datos): 'adivino' {id} · 'pista' · 'pasar'
export default function PartidaMarca({ s, yoId, accion }) {
  const [abierto, setAbierto] = useState(null)
  const enviarAdivino = useAdivinoSeguro(s, accion)
  const seg = useRestante(s)
  const miTurno = s.fase === 'jugando' && s.turno?.id === yoId
  const pistaLista = miTurno && s.ronda > s.pistaDesde && s.pistas?.[yoId] !== s.ronda
  // Aviso con vibración cuando empieza mi turno
  const avisoPrevio = useRef(s.aviso?.t)
  useEffect(() => {
    if (s.aviso && s.aviso.t !== avisoPrevio.current) toast(s.aviso.texto, { id: 'sno-aviso-turno', duration: 3500 })
    avisoPrevio.current = s.aviso?.t
  }, [s.aviso])
  const turnoPrevio = useRef(null)
  useEffect(() => {
    if (miTurno && turnoPrevio.current !== s.turno.n) navigator.vibrate?.([120, 80, 120])
    turnoPrevio.current = s.turno?.n
  }, [miTurno, s.turno?.n])

  return (
    <div className="space-y-4">
      {s.fase === 'jugando' && s.siguiente && <Siguiente s={s} yoId={yoId} />}
      {s.fase === 'jugando' && s.enPausa && (
        <section className="rounded-3xl border-2 border-amber-400 bg-amber-50 p-5 text-center text-amber-900">
          <p className="text-[24px] font-black">⏸️ Juego en pausa</p>
          <p className="mt-1 text-[14px]">{s.pausaDe ? `Lo pausó ${s.pausaDe}.` : ''} Cuando estén listos, cualquiera puede seguir.</p>
          <button onClick={() => accion('pausa')} className="mt-3 inline-flex h-12 items-center gap-2 rounded-full bg-[color:var(--sno-acento)] px-6 font-bold text-[#160a05]"><Play size={18} />Seguir el juego</button>
        </section>
      )}
      {s.fase === 'jugando' && <Atascado s={s} seg={seg} />}

      {/* Mi turno: limpio, solo el reloj y la guía para preguntar */}
      {s.fase === 'jugando' && !s.siguiente && miTurno && (
        <section className="space-y-5 text-center">
          <p className="text-[26px] font-black leading-tight">¡Es tu turno!</p>
          <div className="flex justify-center"><Reloj seg={seg} grande /></div>
          <GuiaTipos s={s} id={yoId} yoId={yoId} accion={accion} />
          {pistaLista && (
            <button onClick={() => accion('pista')} className="inline-flex h-11 items-center gap-2 rounded-full border-2 border-[#f2b134] px-5 font-bold text-[#f2b134]"><Lightbulb size={17} />Pedir pista</button>
          )}
        </section>
      )}
      {miTurno && !s.siguiente && s.hayBots && <Responder enviar={texto => accion('respuesta', { texto })} />}

      {/* Turno de otro: de quién es, el reloj, su marca en grande y el botón «adivinó» */}
      {s.fase === 'jugando' && !s.siguiente && !miTurno && s.turno && (
        <TurnoDeOtro s={s} seg={seg} adivino={enviarAdivino} />
      )}

      <TarjetaPista s={s} yoId={yoId} />

      {/* Adivinó al filo: se acabó su turno pero todavía se le puede marcar */}
      {s.fase === 'jugando' && s.tarde && s.tarde !== yoId && (s.siguiente || s.tarde !== s.turno?.id) && !s.adivinaron.some(a => a.id === s.tarde) && (
        <button onClick={() => setAbierto(s.tarde)} className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-[14px] font-semibold text-slate-500">
          ¿{nombreDe(s, s.tarde)} había adivinado justo al final? Marcalo aquí
        </button>
      )}

      {s.fase === 'jugando' && !s.enPausa && !s.siguiente && !miTurno && (
        <div className="text-center">
          <button onClick={() => accion('pausa')} className="inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-semibold text-slate-500"><Pause size={14} />Pausar</button>
        </div>
      )}

      {s.fase === 'fin' && <Podio s={s} />}

      {/* Los nombres y marcas de todos: solo antes de empezar y al final */}
      {s.fase !== 'jugando' && (
      <section>
        <p className="mb-2 flex items-baseline justify-between text-[13px] font-bold text-slate-500">
          <span>Jugadores · {categoria(s.categoria).nombre}</span>
          <span>{s.adivinaron.length} de {s.orden.length} adivinaron</span>
        </p>
        <div className="grid grid-cols-2 gap-2.5">
          {s.orden.map(id => {
            const adivino = s.adivinaron.find(a => a.id === id)
            const yo = id === yoId
            return (
              <div key={id} className="min-h-[72px] rounded-2xl border-2 border-slate-200 bg-white p-3 text-left">
                <span className="block text-[19px] font-black leading-tight">{yo ? `${nombreDe(s, id)} (vos)` : `${s.jugadores?.find(j => j.id === id)?.bot ? '🤖 ' : ''}${nombreDe(s, id)}`}</span>
                <span className="mt-1 block text-[13px] font-semibold text-slate-500">{adivino ? '✅ ' : '🐢 '}{revelar(s.marcas[id])}</span>
              </div>
            )
          })}
        </div>
      </section>
      )}

      {abierto && <VerMarca s={s} id={abierto} cerrar={() => setAbierto(null)} adivino={() => { enviarAdivino(abierto); setAbierto(null) }} />}
    </div>
  )
}

// «¡Adivinó!» tiene que llegar sí o sí: se reenvía hasta que el anfitrión lo anota (si no, avisa)
function useAdivinoSeguro(s, accion) {
  const [pendiente, setPendiente] = useState(null)
  const ya = pendiente && s.adivinaron.some(a => a.id === pendiente.id)
  useEffect(() => {
    if (!pendiente) return
    if (ya) { setPendiente(null); return }
    if (s.fase !== 'jugando') { setPendiente(null); return }
    const t = setTimeout(() => {
      if (pendiente.intento >= 4) {
        toast.error(`No se pudo anotar que ${nombreDe(s, pendiente.id)} adivinó. Revisá que la pantalla del anfitrión siga abierta y volvé a intentarlo.`, { duration: 6000 })
        setPendiente(null)
        return
      }
      accion('adivino', { id: pendiente.id })
      setPendiente(p => p && { ...p, intento: p.intento + 1 })
    }, 1500)
    return () => clearTimeout(t)
  }, [pendiente, ya, s.fase]) // eslint-disable-line react-hooks/exhaustive-deps
  return id => {
    accion('adivino', { id })
    setPendiente({ id, intento: 0 })
    toast(`Anotando que ${nombreDe(s, id)} adivinó…`, { id: 'sno-adivino', duration: 1500 })
  }
}

// Con bots no hay quien te diga «¡adivinaste!»: escribís tu respuesta y la app la revisa
function Responder({ enviar }) {
  const [texto, setTexto] = useState('')
  return (
    <form onSubmit={e => { e.preventDefault(); if (texto.trim()) { enviar(texto); setTexto('') } }} className="flex gap-2">
      <input value={texto} onChange={e => setTexto(e.target.value)} maxLength={40} placeholder="¿Qué marca sos? Escribila…"
        className="h-12 min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white px-4 text-[15px] outline-none focus:border-[color:var(--sno-acento)]" />
      <button className="h-12 shrink-0 rounded-2xl bg-[color:var(--sno-acento)] px-4 font-bold text-[#160a05]">Responder</button>
    </form>
  )
}

// Pantalla de quien NO está en turno: limpia, con la marca de quien juega y el botón para cuando adivina
function TurnoDeOtro({ s, seg, adivino }) {
  const id = s.turno.id
  const [seguro, setSeguro] = useState(false)
  useEffect(() => setSeguro(false), [id])
  const ya = s.adivinaron.some(a => a.id === id)
  return (
    <section className="space-y-4 text-center">
      <div className="flex items-center justify-center gap-4">
        <Reloj seg={seg} />
        <p className="text-left text-[22px] font-black leading-tight">Turno de<br />{nombreDe(s, id)}</p>
      </div>
      <div className="rounded-3xl border border-slate-200 bg-white px-4 py-8">
        <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-slate-500">Su marca</p>
        <p className="mt-2 break-words text-[48px] font-black leading-[0.95] tracking-[-0.03em] text-[color:var(--sno-acento-2)]">{revelar(s.marcas[id])}</p>
      </div>
      {!ya && !seguro && (
        <button onClick={() => setSeguro(true)} className="h-16 w-full rounded-2xl bg-[color:var(--sno-acento)] text-[20px] font-black text-[#160a05]">✅ ¡{nombreDe(s, id)} adivinó!</button>
      )}
      {!ya && seguro && (
        <div className="rounded-2xl border border-slate-200 p-4">
          <p className="text-[17px] font-bold">¿Seguro que dijo «{revelar(s.marcas[id])}»?</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button onClick={() => setSeguro(false)} className="h-14 rounded-2xl border border-slate-200 font-bold">No</button>
            <button onClick={() => { adivino(id); setSeguro(false) }} className="h-14 rounded-2xl bg-emerald-500 text-[18px] font-black text-[#05210f]">Sí, adivinó</button>
          </div>
        </div>
      )}
    </section>
  )
}

// La marca de alguien en grande, con «¡Adivinó!» si es su turno
function VerMarca({ s, id, cerrar, adivino }) {
  const [seguro, setSeguro] = useState(false)
  const yaAdivino = s.adivinaron.some(a => a.id === id)
  const puede = s.fase === 'jugando' && !yaAdivino && (s.turno?.id === id || s.tarde === id)
  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center bg-[#0e0e0e]/95 p-6 text-center backdrop-blur" onClick={cerrar}>
      <div className="w-full max-w-sm" onClick={e => e.stopPropagation()}>
        <p className="text-[15px] font-bold uppercase tracking-[0.18em] text-slate-400">La marca de {nombreDe(s, id)}</p>
        <p className="mt-4 break-words text-[52px] font-black leading-[0.95] tracking-[-0.03em] text-[color:var(--sno-acento-2)]">{revelar(s.marcas[id])}</p>
        {puede && !seguro && (
          <button onClick={() => setSeguro(true)} className="mt-10 h-16 w-full rounded-2xl bg-[color:var(--sno-acento)] text-[20px] font-black text-[#160a05]">
            ✅ ¡{nombreDe(s, id)} adivinó!
          </button>
        )}
        {puede && seguro && (
          <div className="mt-10 rounded-2xl border border-white/20 p-4">
            <p className="text-[17px] font-bold text-white">¿Seguro que {nombreDe(s, id)} dijo «{revelar(s.marcas[id])}»?</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button onClick={() => setSeguro(false)} className="h-14 rounded-2xl border border-white/25 font-bold text-white">No</button>
              <button onClick={adivino} className="h-14 rounded-2xl bg-emerald-500 text-[18px] font-black text-[#05210f]">Sí, adivinó</button>
            </div>
          </div>
        )}
        <button onClick={cerrar} className="mx-auto mt-5 flex items-center gap-1.5 rounded-full border border-white/25 px-5 py-2.5 font-bold text-white"><X size={16} />Cerrar</button>
      </div>
    </div>
  )
}

export function Podio({ s, grande = false }) {
  const faltan = s.orden.filter(id => !s.adivinaron.some(a => a.id === id))
  const medallas = ['🥇', '🥈', '🥉']
  return (
    <section className={`rounded-3xl border border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)] p-5 ${grande ? 'text-3xl' : ''}`}>
      <p className={`font-black ${grande ? 'text-5xl' : 'text-[24px]'}`}>🏁 Resultados</p>
      <ol className="mt-3 space-y-1.5">
        {s.adivinaron.map((a, i) => (
          <li key={a.id} className="flex items-baseline gap-2">
            <span className="w-8 shrink-0">{medallas[i] || `${i + 1}.`}</span>
            <b>{nombreDe(s, a.id)}</b>
            <span className="text-slate-500">· {revelar(s.marcas[a.id])} · ronda {a.ronda}</span>
          </li>
        ))}
        {faltan.map(id => (
          <li key={id} className="flex items-baseline gap-2">
            <span className="w-8 shrink-0">🐢</span><b>{nombreDe(s, id)}</b><span className="text-slate-500">· no adivinó ({revelar(s.marcas[id])})</span>
          </li>
        ))}
      </ol>
    </section>
  )
}

// Entre turno y turno: 2 segundos para que todos vean a quién le toca
export function Siguiente({ s, yoId, grande = false }) {
  const mio = s.siguiente.id === yoId
  return (
    <section className={`rounded-3xl border-2 border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)] text-center ${grande ? 'p-10' : 'p-6'}`}>
      <p className={`font-bold uppercase tracking-[0.16em] text-slate-500 ${grande ? 'text-3xl' : 'text-[12px]'}`}>Terminó el turno de {nombreDe(s, s.siguiente.antes)}</p>
      <p className={`mt-2 font-black leading-tight ${grande ? 'text-[96px]' : 'text-[30px]'}`}>👉 {mio ? '¡Te toca a vos!' : `Le toca a ${nombreDe(s, s.siguiente.id)}`}</p>
      <p className={`mt-1 text-slate-500 ${grande ? 'text-3xl' : 'text-[14px]'}`}>Preparate…</p>
    </section>
  )
}

// Si el reloj llegó a 0 y el turno no cambia, la pantalla del anfitrión está bloqueada o cerrada
function Atascado({ s, seg }) {
  const [viejo, setViejo] = useState(false)
  // Trabado: el respiro entre turnos no termina, o el reloj llegó a 0 y no pasa nada
  const trabado = s.siguiente ? `s${s.siguiente.id}` : seg <= 0 && !s.enPausa ? `t${s.turno?.n}` : null
  useEffect(() => {
    setViejo(false)
    if (!trabado) return
    const t = setTimeout(() => setViejo(true), 6000)
    return () => clearTimeout(t)
  }, [trabado])
  if (!viejo) return null
  return <p className="rounded-2xl bg-amber-50 p-3 text-center text-[14px] font-semibold text-amber-800">⏳ Esperando al anfitrión… Pedile que abra el panel del juego (si su pantalla se bloquea, el juego se detiene).</p>
}
