import { Wallet } from 'lucide-react'
import { ui } from '../marca.jsx'
import { calcularReparto, dinero, conSigno, itemsCuenta } from '../gastos.js'
import { esRifa } from '../rifas.js'
import TablaReparto, { QuienPagaAQuien } from '../TablaReparto.jsx'

// Cuadre de gastos: total por persona (−pone / +le devuelven) y, si se quiere, quién le paga a quién
export default function GastosParticipante({ ev }) {
  const personas = (ev.reparto || []).map(p => ({ ...p, pagado: Number(p.pagado) }))
  const r = calcularReparto(personas, itemsCuenta((ev.encargos || []).filter(i => !esRifa(i))))
  if (!r.total) return null
  const yo = personas.find(p => p.yo)
  const mio = yo ? r.saldos[yo.id] || 0 : 0
  return (
    <div className={ui.tarjeta}>
      <h3 className="flex items-center gap-2 text-lg font-bold"><Wallet size={20} className="text-teal-700" />Gastos</h3>
      <p className="mt-1 text-[14px] text-slate-600">Total {dinero(r.total)} · somos {r.pagan} · {r.parejo ? <>toca <b>{dinero(r.cuota)}</b> c/u</> : 'a cada quien le toca según lo que consume'}</p>
      {yo && (
        <div className={`mt-3 rounded-2xl p-4 ${mio < 0 ? 'bg-rose-50 text-rose-900' : mio > 0 ? 'bg-emerald-50 text-emerald-900' : 'bg-slate-50 text-slate-700'}`}>
          <p className="text-[13px] font-semibold opacity-80">Tu total</p>
          <p className="text-[28px] font-bold leading-tight tabular-nums">{conSigno(mio)}</p>
          <p className="text-sm font-semibold">{!yo.paga ? 'No entrás en el reparto' : mio < 0 ? `Ponés ${dinero(mio)}` : mio > 0 ? `Te devuelven ${dinero(mio)}` : 'Estás a mano ✅'}</p>
          <p className="mt-1 text-[12px] opacity-75">Gastaste {dinero(Math.round(yo.pagado * 100))}{yo.paga ? ` · te toca ${dinero(r.debe[yo.id] || 0)}` : ''}</p>
        </div>
      )}
      <p className="mt-4 text-sm font-bold">Total por persona <span className="font-normal text-slate-500">· tocá un nombre para ver el detalle</span></p>
      <TablaReparto personas={personas} r={r} />
      <QuienPagaAQuien transferencias={r.transferencias} />
      <p className="mt-3 text-[12px] text-slate-400">«−» es lo que pone cada uno; «+» lo que le devuelven. Se recalcula cuando alguien anota lo que gastó.</p>
    </div>
  )
}
