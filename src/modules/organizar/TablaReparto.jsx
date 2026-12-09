import { aCentavos, dinero } from './gastos.js'

// Cuadre por persona: cuánto gastó, cuánto le toca y si pone o le devuelven.
// r = calcularReparto(personas). Con alternarPaga se muestra la casilla «entra en el reparto» (solo el panel).
export default function TablaReparto({ personas, r, alternarPaga, nombreCompleto = false }) {
  const filas = personas.map(p => {
    const gasto = aCentavos(p.pagado)
    const saldo = r.saldos[p.id] || 0
    return { ...p, gasto, saldo, toca: gasto - saldo }
  }).sort((a, b) => a.saldo - b.saldo)   // primero los que ponen, luego a mano, luego a quienes les devuelven
  return (
    <ul className="mt-3 space-y-1.5">
      {filas.map(p => (
        <li key={p.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl px-3 py-2 text-sm ${p.yo ? 'bg-teal-50 ring-1 ring-teal-700/30' : 'bg-white'}`}>
          {alternarPaga && <input id={`paga-${p.id}`} type="checkbox" checked={p.paga} onChange={e => alternarPaga(p.id, e.target.checked)} className="h-4 w-4 accent-teal-700" title="Entra en el reparto" />}
          <label htmlFor={alternarPaga ? `paga-${p.id}` : undefined} className={`min-w-0 flex-1 basis-28 font-semibold ${p.paga ? '' : 'text-slate-400 line-through'}`}>
            {p.yo ? 'Vos' : nombreCompleto ? p.nombre : p.nombre.split(' ')[0]}
          </label>
          <span className="text-[12px] tabular-nums text-slate-500">Gastó {dinero(p.gasto)} · {p.paga ? `le toca ${dinero(p.toca)}` : 'no entra'}</span>
          <span className={`ml-auto shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold tabular-nums ${p.saldo < 0 ? 'bg-rose-100 text-rose-800' : p.saldo > 0 ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'}`}>
            {p.saldo < 0 ? `Pone ${dinero(p.saldo)}` : p.saldo > 0 ? `Le devuelven ${dinero(p.saldo)}` : 'A mano'}
          </span>
        </li>
      ))}
    </ul>
  )
}
