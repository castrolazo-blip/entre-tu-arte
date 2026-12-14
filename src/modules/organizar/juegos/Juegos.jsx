import { useState } from 'react'
import Anfitrion from './Anfitrion.jsx'
import AnfitrionMarca from './AnfitrionMarca.jsx'
import AnfitrionImpostor from './AnfitrionImpostor.jsx'
import AnfitrionRapido from './AnfitrionRapido.jsx'
import { ResumenAdmin } from './Resumen.jsx'

export const JUEGOS = [
  { id: 'bingo', titulo: '🎱 Bingo', texto: 'El que se duerme pierde' },
  { id: 'marca', titulo: '🏷️ Adivina la marca', texto: 'Todos la ven menos vos' },
  { id: 'impostor', titulo: '🕵️ El impostor', texto: 'Uno disimula sin saber' },
  { id: 'rapido', titulo: '⚡ El más rápido', texto: 'Preguntas contra reloj' },
]

// Sección «🎮 Juegos» del panel: elegís el juego y lo dirigís. Uno a la vez por evento.
export default function Juegos({ ev, invitados }) {
  const clave = `sno-juego-activo-${ev.id}`
  const [activo, setActivo] = useState(() => { try { return localStorage.getItem(clave) || 'bingo' } catch { return 'bingo' } })
  function elegir(id) {
    setActivo(id)
    try { localStorage.setItem(clave, id) } catch { /* sin memoria */ }
  }
  return (
    <div className="space-y-5">
      <div>
        <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[color:var(--sno-acento-2)]">🎮 Juegos</p>
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {JUEGOS.map(j => (
            <button key={j.id} onClick={() => elegir(j.id)}
              className={`rounded-2xl border-2 p-3.5 text-left transition ${activo === j.id ? 'border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)]' : 'border-slate-200 bg-white'}`}>
              <span className="block text-[17px] font-bold leading-tight">{j.titulo}</span>
              <span className="mt-1 block text-[13px] text-slate-500">{j.texto}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-slate-500">Los invitados ven en su teléfono el juego que tengás abierto aquí.</p>
      </div>
      {activo === 'marca' ? <AnfitrionMarca key="marca" ev={ev} invitados={invitados} />
        : activo === 'impostor' ? <AnfitrionImpostor key="impostor" ev={ev} invitados={invitados} />
        : activo === 'rapido' ? <AnfitrionRapido key="rapido" ev={ev} invitados={invitados} />
        : <Anfitrion key="bingo" ev={ev} invitados={invitados} />}
      <ResumenAdmin ev={ev} />
    </div>
  )
}
