import { Ticket } from 'lucide-react'
import { ui } from '../marca.jsx'
import { esRifa, premioDe, leerRifa } from '../rifas.js'

// Rifas del evento: cada quien ve su resultado («¡Sos el ganador!», «¡Seguí participando!» o «No participaste»)
export default function RifasParticipante({ ev }) {
  const rifas = (ev.encargos || []).filter(esRifa)
  if (!rifas.length) return null
  const yo = (ev.reparto || []).find(p => p.yo)?.id
  return (
    <div className={ui.tarjeta}>
      <h3 className="flex items-center gap-2 text-lg font-bold"><Ticket size={20} className="text-fuchsia-600" />Rifas</h3>
      <ul className="mt-3 space-y-2">
        {rifas.map(r => {
          const info = leerRifa(r)
          const ganador = r.responsables[0]
          const gane = !!ganador?.yo
          const participo = yo ? info.participa(yo) : true
          const n = info.cantidad
          const entre = `entre ${n} ${n === 1 ? 'persona' : 'personas'}`
          return (
            <li key={r.id} className={`rounded-2xl p-4 ${gane ? 'bg-gradient-to-br from-fuchsia-600 to-teal-700 text-white' : 'bg-slate-50'}`}>
              <p className="font-bold">🎟️ {premioDe(r)}</p>
              {ganador ? (
                <>
                  <p className="mt-2 text-xl font-bold">{gane ? '🏆 ¡Sos el ganador! 🎉' : participo ? '🍀 ¡Seguí participando!' : 'No participaste'}</p>
                  <p className={`mt-1 text-[13px] ${gane ? 'text-white/80' : 'text-slate-500'}`}>{gane ? `Ganaste ${entre}` : `Ganó: ${ganador.nombre} · ${entre}`}</p>
                </>
              ) : (
                <p className="mt-2 text-sm font-semibold text-fuchsia-700">Todavía no se rifa… ¡suerte! 🍀</p>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
