import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Ticket, Check, Loader2, Trash2, Shuffle, MessageCircle, Plus, X } from 'lucide-react'
import { ui } from '../marca.jsx'
import { encargosDe, crearEncargoRifa, borrarEncargo, asignarEncargo, quitarResponsable, pagadores, mensajeError } from '../servicio.js'
import { textoRifa } from '../whatsapp.js'
import { PREFIJO, esRifa, premioDe, codificarRifa, leerRifa, elegirAlAzar } from '../rifas.js'

// Rifas dentro del evento: premio, quién participa y ganador al azar. No usa tablas nuevas (ver rifas.js).
export default function Rifas({ ev, invitados }) {
  const [rifas, setRifas] = useState(null)
  const [paga, setPaga] = useState({})
  const [nueva, setNueva] = useState(null)          // { premio, elegidos: [] } mientras se arma
  const [ocupado, setOcupado] = useState(null)
  const nombres = Object.fromEntries(invitados.map(i => [i.persona_id, i.nombre]))
  const todos = invitados.map(i => i.persona_id)

  const recargar = useCallback(async () => {
    try { const [l, p] = await Promise.all([encargosDe(ev.id), pagadores(ev.id)]); setRifas(l.filter(esRifa)); setPaga(p) }
    catch (e) { toast.error(mensajeError(e)) }
  }, [ev.id])
  useEffect(() => { recargar() }, [recargar])

  async function hacer(clave, fn, ok) {
    setOcupado(clave)
    try { await fn(); await recargar(); if (ok) toast.success(ok); return true }
    catch (e) { toast.error(e?.message === 'rifa_grande' ? 'Son demasiadas personas para esta rifa: desmarcá algunas.' : mensajeError(e)); return false }
    finally { setOcupado(null) }
  }
  if (!rifas) return null

  // Quien ya ganó una rifa de este evento queda fuera de las siguientes (se puede volver a marcar a mano)
  const ganadoresDe = (excepto = null) => new Set(rifas.filter(r => r.id !== excepto).flatMap(r => r.responsables))
  // Por defecto participan los que entran en la cuenta (los que sí fueron) y todavía no ganaron nada
  const abrirNueva = () => { const ya = ganadoresDe(); setNueva({ premio: '', elegidos: invitados.filter(i => paga[i.persona_id] !== false && !ya.has(i.persona_id)).map(i => i.persona_id) }) }
  const alternar = id => setNueva(n => ({ ...n, elegidos: n.elegidos.includes(id) ? n.elegidos.filter(x => x !== id) : [...n.elegidos, id] }))
  const participantesDe = r => { const l = leerRifa(r); return todos.filter(l.participa) }

  // Se crea y se rifa en el mismo momento: la rifa nunca queda abierta sin ganador
  async function rifarNueva() {
    const premio = nueva.premio.trim()
    if (premio.length < 2) { toast.error('Escribí el premio'); return }
    if (!nueva.elegidos.length) { toast.error('Marcá al menos una persona'); return }
    const bien = await hacer('nueva', async () => {
      const detalle = codificarRifa(nueva.elegidos, todos)
      const id = await crearEncargoRifa(ev.id, (PREFIJO + premio).slice(0, 60), detalle)
      await asignarEncargo(id, elegirAlAzar(nueva.elegidos))
    }, '¡Ya hay ganador!')
    if (bien) setNueva(null)
  }
  async function volverARifar(r) {
    if (!window.confirm('¿Volver a rifar? El ganador actual deja de serlo y todos verán al nuevo.')) return
    const ya = ganadoresDe(r.id)
    const lista = participantesDe(r).filter(id => !ya.has(id))
    if (!lista.length) { toast.error('No queda nadie para esta rifa: los demás ya ganaron otra'); return }
    await hacer(r.id, async () => {
      for (const g of r.responsables) await quitarResponsable(r.id, g)
      await asignarEncargo(r.id, elegirAlAzar(lista))
    }, '¡Nuevo ganador!')
  }

  return (
    <section className={ui.tarjeta}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="flex flex-1 basis-48 items-center gap-2 text-lg font-bold"><Ticket size={20} className="text-fuchsia-600" />Rifas</h2>
        {!nueva && <button onClick={abrirNueva} className={ui.btnMini}><Plus size={14} />Nueva rifa</button>}
      </div>
      {!rifas.length && !nueva && <p className="mt-1 text-sm text-slate-500">Rifá algo entre los que fueron (un pedazo de carne, el arreglo de la mesa…). La app elige al ganador al azar y cada quien ve su resultado en su enlace.</p>}

      {nueva && (
        <form onSubmit={e => { e.preventDefault(); rifarNueva() }} className="mt-3 rounded-2xl border border-slate-200 p-3">
          <label htmlFor="rifa-premio" className={ui.etiqueta}>Premio</label>
          <input id="rifa-premio" value={nueva.premio} onChange={e => setNueva(n => ({ ...n, premio: e.target.value }))} maxLength={55} placeholder="Ej.: pedazo de carne" className={`${ui.campo} mt-1.5`} />
          <p className={`${ui.etiqueta} mt-3`}>Participan ({nueva.elegidos.length})</p>
          <p className="text-[12px] text-slate-500">Vienen marcados los que entran en la cuenta de gastos. Los que ya ganaron una rifa (🏆) quedan fuera. Tocá un nombre para quitarlo o ponerlo.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {invitados.map(i => {
              const on = nueva.elegidos.includes(i.persona_id)
              const gano = ganadoresDe().has(i.persona_id)
              return <button type="button" key={i.persona_id} onClick={() => alternar(i.persona_id)}
                className={`inline-flex h-9 items-center gap-1 rounded-full border px-3 text-[13px] font-semibold ${on ? 'border-fuchsia-600 bg-fuchsia-600 text-white' : 'border-slate-200 bg-white text-slate-500 line-through'}`}>
                {on && <Check size={13} />}{gano && '🏆 '}{i.nombre}
              </button>
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button disabled={ocupado === 'nueva' || !nueva.elegidos.length} className={`${ui.btn} bg-fuchsia-600 hover:bg-fuchsia-700`}>{ocupado === 'nueva' ? <Loader2 size={18} className="animate-spin" /> : <Shuffle size={18} />}Rifar</button>
            <button type="button" onClick={() => setNueva(null)} className={ui.btnSuave}><X size={16} />Cancelar</button>
          </div>
        </form>
      )}

      <ul className="mt-3 space-y-2">
        {rifas.map(r => {
          const lista = participantesDe(r)
          const n = leerRifa(r).cantidad || lista.length
          const ganador = r.responsables[0] ? nombres[r.responsables[0]] || 'alguien que ya no está invitado' : null
          const texto = ganador ? textoRifa(ev, premioDe(r), ganador, n) : ''
          return (
            <li key={r.id} className={`rounded-2xl border p-3 ${ganador ? 'border-fuchsia-200 bg-fuchsia-50/60' : 'border-slate-200'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <p className="min-w-0 flex-1 basis-48"><span className="font-bold">🎟️ {premioDe(r)}</span><span className="text-[13px] text-slate-500"> · entre {n} {n === 1 ? 'persona' : 'personas'}</span></p>
                <button disabled={!!ocupado} onClick={() => { if (window.confirm(`¿Borrar la rifa «${premioDe(r)}»?`)) hacer(r.id, () => borrarEncargo(r.id)) }} className="grid h-8 w-8 place-items-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Borrar rifa ${premioDe(r)}`}><Trash2 size={15} /></button>
              </div>
              <p className="mt-1 text-[12px] text-slate-500">{lista.map(id => (nombres[id] || '').split(' ')[0]).filter(Boolean).join(', ')}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <p className="min-w-0 flex-1 basis-48 text-lg font-bold">{ganador ? `🏆 Ganó: ${ganador}` : 'Sin ganador'}</p>
                {ganador && <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" className={ui.btnMini}><MessageCircle size={14} className="text-[#25D366]" />Enviar al grupo</a>}
                <button disabled={!!ocupado} onClick={() => volverARifar(r)} className={ui.btnMini}>{ocupado === r.id ? <Loader2 size={14} className="animate-spin" /> : <Shuffle size={14} />}{ganador ? 'Volver a rifar' : 'Rifar'}</button>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
