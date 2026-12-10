import { Ticket } from 'lucide-react'
import { ui } from '../marca.jsx'

// Rifas del evento: premio, si participás y quién ganó
export default function RifasParticipante({ ev }) {
  const rifas = ev.rifas || []
  if (!rifas.length) return null
  return (
    <div className={ui.tarjeta}>
      <h3 className="flex items-center gap-2 text-lg font-bold"><Ticket size={20} className="text-fuchsia-600" />Rifas</h3>
      <ul className="mt-3 space-y-2">
        {rifas.map(r => (
          <li key={r.id} className={`rounded-2xl p-4 ${r.gane ? 'bg-gradient-to-br from-fuchsia-600 to-teal-700 text-white' : 'bg-slate-50'}`}>
            <p className="font-bold">🎟️ {r.premio}</p>
            {r.ganador ? (
              <>
                <p className="mt-2 text-xl font-bold">{r.gane ? '🏆 ¡Sos el ganador! 🎉' : r.participo ? '🍀 ¡Seguí participando!' : 'No participaste'}</p>
                {!r.gane && <p className="mt-1 text-[13px] text-slate-500">Ganó: {r.ganador} · entre {r.participantes} {r.participantes === 1 ? 'persona' : 'personas'}</p>}
                {r.gane && <p className="mt-1 text-[13px] text-white/80">Entre {r.participantes} {r.participantes === 1 ? 'persona' : 'personas'}</p>}
              </>
            ) : (
              <>
                <p className="text-[13px] text-slate-500">Entre {r.participantes} {r.participantes === 1 ? 'persona' : 'personas'}{r.participo ? ' · participás' : ' · no participás'}</p>
                <p className="mt-2 text-sm font-semibold text-fuchsia-700">Todavía no se rifa… ¡suerte! 🍀</p>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
