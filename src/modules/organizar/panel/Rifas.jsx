import { useCallback, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { Ticket, Check, Loader2, Trash2, Shuffle, MessageCircle, Plus, X } from 'lucide-react'
import { ui } from '../marca.jsx'
import { rifasDe, crearRifa, borrarRifa, rifar, pagadores, mensajeError } from '../servicio.js'
import { textoRifa } from '../whatsapp.js'

// Rifas dentro del evento: premio, quién participa y ganador elegido al azar por la base de datos
export default function Rifas({ ev, invitados }) {
  const [rifas, setRifas] = useState(null)
  const [paga, setPaga] = useState({})
  const [nueva, setNueva] = useState(null)          // { premio, elegidos: [] } mientras se arma
  const [ocupado, setOcupado] = useState(null)
  const nombres = Object.fromEntries(invitados.map(i => [i.persona_id, i.nombre]))

  const recargar = useCallback(async () => {
    try { const [r, p] = await Promise.all([rifasDe(ev.id), pagadores(ev.id)]); setRifas(r); setPaga(p) }
    catch (e) { toast.error(mensajeError(e)) }
  }, [ev.id])
  useEffect(() => { recargar() }, [recargar])

  async function hacer(clave, fn, ok) {
    setOcupado(clave)
    try { await fn(); await recargar(); if (ok) toast.success(ok); return true } catch (e) { toast.error(mensajeError(e)); return false } finally { setOcupado(null) }
  }
  if (!rifas) return null

  // Por defecto participan los que entran en la cuenta (los que sí fueron)
  const abrirNueva = () => setNueva({ premio: '', elegidos: invitados.filter(i => paga[i.persona_id] !== false).map(i => i.persona_id) })
  const alternar = id => setNueva(n => ({ ...n, elegidos: n.elegidos.includes(id) ? n.elegidos.filter(x => x !== id) : [...n.elegidos, id] }))

  return (
    <section className={ui.tarjeta}>
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="flex flex-1 basis-48 items-center gap-2 text-lg font-bold"><Ticket size={20} className="text-fuchsia-600" />Rifas</h2>
        {!nueva && <button onClick={abrirNueva} className={ui.btnMini}><Plus size={14} />Nueva rifa</button>}
      </div>
      {!rifas.length && !nueva && <p className="mt-1 text-sm text-slate-500">Rifá algo entre los que fueron (un pedazo de carne, el arreglo de la mesa…). La app elige al ganador al azar y todos lo ven en su enlace.</p>}

      {nueva && (
        <form onSubmit={e => { e.preventDefault(); if (nueva.premio.trim().length < 2) { toast.error('Escribí el premio'); return } hacer('nueva', () => crearRifa(ev.id, nueva.premio.trim(), nueva.elegidos), 'Rifa creada: ya podés rifar').then(bien => { if (bien) setNueva(null) }) }}
          className="mt-3 rounded-2xl border border-slate-200 p-3">
          <label htmlFor="rifa-premio" className={ui.etiqueta}>Premio</label>
          <input id="rifa-premio" value={nueva.premio} onChange={e => setNueva(n => ({ ...n, premio: e.target.value }))} maxLength={120} placeholder="Ej.: pedazo de carne" className={`${ui.campo} mt-1.5`} />
          <p className={`${ui.etiqueta} mt-3`}>Participan ({nueva.elegidos.length})</p>
          <p className="text-[12px] text-slate-500">Vienen marcados los que entran en la cuenta de gastos.</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {invitados.map(i => {
              const on = nueva.elegidos.includes(i.persona_id)
              return <button type="button" key={i.persona_id} onClick={() => alternar(i.persona_id)}
                className={`inline-flex h-9 items-center gap-1 rounded-full border px-3 text-[13px] font-semibold ${on ? 'border-fuchsia-600 bg-fuchsia-600 text-white' : 'border-slate-200 bg-white text-slate-500 line-through'}`}>
                {on && <Check size={13} />}{i.nombre}
              </button>
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button disabled={ocupado === 'nueva' || !nueva.elegidos.length} className={ui.btn}>{ocupado === 'nueva' ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />}Crear rifa</button>
            <button type="button" onClick={() => setNueva(null)} className={ui.btnSuave}><X size={16} />Cancelar</button>
          </div>
        </form>
      )}

      <ul className="mt-3 space-y-2">
        {rifas.map(r => {
          const n = r.participantes.length
          const ganador = r.ganador ? nombres[r.ganador] || 'alguien que ya no está invitado' : null
          const texto = ganador ? textoRifa(ev, r.premio, ganador, n) : ''
          return (
            <li key={r.id} className={`rounded-2xl border p-3 ${ganador ? 'border-fuchsia-200 bg-fuchsia-50/60' : 'border-slate-200'}`}>
              <div className="flex flex-wrap items-center gap-2">
                <p className="min-w-0 flex-1 basis-48"><span className="font-bold">🎟️ {r.premio}</span><span className="text-[13px] text-slate-500"> · entre {n} {n === 1 ? 'persona' : 'personas'}</span></p>
                <button disabled={!!ocupado} onClick={() => { if (window.confirm(`¿Borrar la rifa «${r.premio}»?`)) hacer(r.id, () => borrarRifa(r.id)) }} className="grid h-8 w-8 place-items-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-600" aria-label={`Borrar rifa ${r.premio}`}><Trash2 size={15} /></button>
              </div>
              <p className="mt-1 text-[12px] text-slate-500">{r.participantes.map(id => (nombres[id] || '').split(' ')[0]).filter(Boolean).join(', ')}</p>
              {ganador ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <p className="min-w-0 flex-1 basis-48 text-lg font-bold">🏆 Ganó: {ganador}</p>
                  <a href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noreferrer" className={ui.btnMini}><MessageCircle size={14} className="text-[#25D366]" />Enviar al grupo</a>
                  <button disabled={!!ocupado} onClick={() => { if (window.confirm('¿Volver a rifar? El ganador actual deja de serlo y todos verán al nuevo.')) hacer(r.id, () => rifar(r.id), '¡Nuevo ganador!') }} className={ui.btnMini}><Shuffle size={14} />Volver a rifar</button>
                </div>
              ) : (
                <button disabled={!!ocupado || !n} onClick={() => hacer(r.id, () => rifar(r.id), '¡Ya hay ganador!')} className={`${ui.btn} mt-2 bg-fuchsia-600 hover:bg-fuchsia-700`}>
                  {ocupado === r.id ? <Loader2 size={18} className="animate-spin" /> : <Shuffle size={18} />}Rifar
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
