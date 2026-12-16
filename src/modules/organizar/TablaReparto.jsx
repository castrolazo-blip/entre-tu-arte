import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { aCentavos, dinero, conSigno } from './gastos.js'

// Total por persona: «Ronald −$5.00» (pone), «Laura +$10.00» (le devuelven). r = calcularReparto(personas, items).
// Tocando el nombre se ve cuánto le toca de cada cosa. Con alternarPaga (solo el panel) está la casilla
// «entra en el reparto», y con alternarExento se le puede quitar una cosa (ej.: no come carne).
export default function TablaReparto({ personas, r, alternarPaga, alternarExento, nombreCompleto = false }) {
  const [abierto, setAbierto] = useState(null)
  const filas = personas.map(p => {
    const gasto = aCentavos(p.pagado)
    const saldo = r.saldos[p.id] || 0
    return { ...p, gasto, saldo, toca: gasto - saldo }
  }).sort((a, b) => a.saldo - b.saldo)   // primero los que ponen, luego a mano, luego a quienes les devuelven
  return (
    <ul className="mt-2 space-y-1.5">
      {filas.map(p => {
        const cosas = (r.detalle?.[p.id] || []).filter(d => d.id !== 'otros' || d.parte)
        const fuera = cosas.filter(d => d.exento).length
        const ver = abierto === p.id
        return (
          <li key={p.id} className={`rounded-xl ${p.yo ? 'bg-teal-50 ring-1 ring-teal-700/30' : 'bg-white'}`}>
            <div className="flex items-center gap-3 px-3 py-2">
              {alternarPaga && <input id={`paga-${p.id}`} type="checkbox" checked={p.paga} onChange={e => alternarPaga(p.id, e.target.checked)} className="h-4 w-4 shrink-0 accent-teal-700" title="Entra en el reparto" aria-label={`${p.nombre} entra en el reparto`} />}
              <button type="button" onClick={() => setAbierto(ver ? null : p.id)} disabled={!p.paga || !cosas.length} aria-expanded={ver} className="min-w-0 flex-1 text-left">
                <span className={`flex items-center gap-1 font-semibold ${p.paga ? '' : 'text-slate-400 line-through'}`}>
                  {p.yo ? 'Vos' : nombreCompleto ? p.nombre : p.nombre.split(' ')[0]}
                  {p.paga && cosas.length > 0 && <ChevronDown size={14} className={`shrink-0 text-slate-400 transition ${ver ? 'rotate-180' : ''}`} />}
                </span>
                <span className="block text-[12px] tabular-nums text-slate-500">Gastó {dinero(p.gasto)} · {p.paga ? `le toca ${dinero(p.toca)}` : 'no entra en el reparto'}{p.paga && fuera ? ` · no paga ${fuera} ${fuera === 1 ? 'cosa' : 'cosas'}` : ''}</span>
              </button>
              <span className="shrink-0 text-right">
                <span className={`block text-lg font-bold tabular-nums ${p.saldo < 0 ? 'text-rose-700' : p.saldo > 0 ? 'text-emerald-700' : 'text-slate-400'}`}>{conSigno(p.saldo)}</span>
                <span className="block text-[11px] font-semibold text-slate-500">{p.saldo < 0 ? 'pone' : p.saldo > 0 ? 'le devuelven' : 'a mano'}</span>
              </span>
            </div>
            {ver && (
              <div className="border-t border-slate-100 px-3 pb-3 pt-2">
                <p className="text-[12px] font-bold text-slate-500">{alternarExento ? 'Lo que le toca pagar · destildá lo que no paga' : 'Lo que le toca de cada cosa'}</p>
                <ul className="mt-1.5 space-y-1">
                  {cosas.map(d => (
                    <li key={d.id} className="flex items-center gap-2 text-[14px]">
                      {alternarExento && d.id !== 'otros' && (
                        <input id={`ex-${p.id}-${d.id}`} type="checkbox" checked={!d.exento} onChange={e => alternarExento(p.id, d.id, !e.target.checked)}
                          className="h-4 w-4 shrink-0 accent-teal-700" aria-label={`${p.nombre} paga ${d.nombre}`} />
                      )}
                      <label htmlFor={`ex-${p.id}-${d.id}`} className={`min-w-0 flex-1 ${d.exento ? 'text-slate-400 line-through' : ''}`}>{d.nombre}</label>
                      <span className={`tabular-nums ${d.exento ? 'text-slate-400' : 'font-semibold'}`}>{d.exento ? 'no paga' : dinero(d.parte)}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 flex justify-between border-t border-slate-100 pt-1.5 text-[14px] font-bold"><span>Le toca en total</span><span className="tabular-nums">{dinero(p.toca)}</span></p>
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

// «Ver quién le paga a quién»: la lista de pagos, plegada por defecto
export function QuienPagaAQuien({ transferencias, abiertoInicial = false }) {
  const [abierto, setAbierto] = useState(abiertoInicial)
  if (!transferencias.length) return null
  return (
    <div className="mt-3">
      <button type="button" onClick={() => setAbierto(a => !a)} aria-expanded={abierto}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left text-sm font-semibold text-slate-700">
        <span>{abierto ? 'Ocultar' : 'Ver'} quién le paga a quién <span className="font-normal text-slate-500">({transferencias.length} {transferencias.length === 1 ? 'pago' : 'pagos'})</span></span>
        <ChevronDown size={17} className={`shrink-0 transition ${abierto ? 'rotate-180' : ''}`} />
      </button>
      {abierto && (
        <ul className="mt-2 space-y-1 px-1 text-sm">
          {transferencias.map((t, k) => (
            <li key={k} className={t.de.yo || t.a.yo ? 'font-bold text-teal-800' : 'text-slate-600'}>
              ➡️ {t.de.yo ? 'Vos le pagás' : `${t.de.nombre.split(' ')[0]} le paga`} {dinero(t.monto)} a {t.a.yo ? 'vos' : t.a.nombre.split(' ')[0]}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
