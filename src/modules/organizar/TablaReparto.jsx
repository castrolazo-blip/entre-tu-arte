import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { aCentavos, dinero, conSigno } from './gastos.js'

// Total por persona: «Ronald −$5.00» (pone), «Laura +$10.00» (le devuelven). r = calcularReparto(personas).
// Con alternarPaga se muestra la casilla «entra en el reparto» (solo el panel).
export default function TablaReparto({ personas, r, alternarPaga, nombreCompleto = false }) {
  const filas = personas.map(p => {
    const gasto = aCentavos(p.pagado)
    const saldo = r.saldos[p.id] || 0
    return { ...p, gasto, saldo, toca: gasto - saldo }
  }).sort((a, b) => a.saldo - b.saldo)   // primero los que ponen, luego a mano, luego a quienes les devuelven
  return (
    <ul className="mt-2 space-y-1.5">
      {filas.map(p => (
        <li key={p.id} className={`flex items-center gap-3 rounded-xl px-3 py-2 ${p.yo ? 'bg-teal-50 ring-1 ring-teal-700/30' : 'bg-white'}`}>
          {alternarPaga && <input id={`paga-${p.id}`} type="checkbox" checked={p.paga} onChange={e => alternarPaga(p.id, e.target.checked)} className="h-4 w-4 shrink-0 accent-teal-700" title="Entra en el reparto" />}
          <label htmlFor={alternarPaga ? `paga-${p.id}` : undefined} className="min-w-0 flex-1">
            <span className={`block font-semibold ${p.paga ? '' : 'text-slate-400 line-through'}`}>{p.yo ? 'Vos' : nombreCompleto ? p.nombre : p.nombre.split(' ')[0]}</span>
            <span className="block text-[12px] tabular-nums text-slate-500">Gastó {dinero(p.gasto)} · {p.paga ? `le toca ${dinero(p.toca)}` : 'no entra en el reparto'}</span>
          </label>
          <span className="shrink-0 text-right">
            <span className={`block text-lg font-bold tabular-nums ${p.saldo < 0 ? 'text-rose-700' : p.saldo > 0 ? 'text-emerald-700' : 'text-slate-400'}`}>{conSigno(p.saldo)}</span>
            <span className="block text-[11px] font-semibold text-slate-500">{p.saldo < 0 ? 'pone' : p.saldo > 0 ? 'le devuelven' : 'a mano'}</span>
          </span>
        </li>
      ))}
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
