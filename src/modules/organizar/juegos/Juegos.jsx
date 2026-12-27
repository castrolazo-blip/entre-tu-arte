import { useState } from 'react'
import Anfitrion, { ModoTv } from './Anfitrion.jsx'
import AnfitrionMarca from './AnfitrionMarca.jsx'
import AnfitrionImpostor from './AnfitrionImpostor.jsx'
import AnfitrionRapido from './AnfitrionRapido.jsx'
import AnfitrionTrivia from './AnfitrionTrivia.jsx'
import AnfitrionStop from './AnfitrionStop.jsx'
import AnfitrionPapa from './AnfitrionPapa.jsx'
import AnfitrionMimica from './AnfitrionMimica.jsx'
import { ResumenAdmin, RankingPlegado } from './Resumen.jsx'
import { Portada } from './MenuJuegos.jsx'
import { CATALOGO } from './catalogo.js'
import { ponerTituloEvento } from './canal.js'

// Sección «🎮 Juegos» del panel: elegís el juego y lo dirigís. Uno a la vez por evento.
export default function Juegos({ ev, invitados }) {
  ponerTituloEvento(ev.id, ev.titulo)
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
          {CATALOGO.map((j, k) => (
            <button key={j.id} onClick={() => elegir(j.id)} aria-label={j.titulo}
              className={`rounded-[26px] p-0.5 transition active:scale-[0.97] ${activo === j.id ? 'bg-[color:var(--sno-acento)]' : 'bg-transparent opacity-80'} ${CATALOGO.length % 2 && k === CATALOGO.length - 1 ? 'col-span-2' : ''}`}>
              <Portada j={j} chico ancho={CATALOGO.length % 2 && k === CATALOGO.length - 1} />
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12px] text-slate-500">Los invitados ven en su teléfono el juego que tengás abierto aquí.</p>
      </div>
      <section className="rounded-3xl border border-slate-200 bg-white p-4">
        <p className="text-[15px] font-bold">📺 Bienvenida en la TV</p>
        <p className="mt-1 text-[13px] text-slate-500">Mientras no haya un juego en curso, la tele muestra «Bienvenidos a {ev.titulo}» con la foto del evento. Conectá la tele a esta fiesta:</p>
        <div className="mt-3"><ModoTv url={`${window.location.origin}${import.meta.env.BASE_URL}organizar/tv?e=${ev.id}&t=${encodeURIComponent(ev.titulo || '')}`} /></div>
      </section>
      {activo === 'marca' ? <AnfitrionMarca key="marca" ev={ev} invitados={invitados} />
        : activo === 'impostor' ? <AnfitrionImpostor key="impostor" ev={ev} invitados={invitados} />
        : activo === 'rapido' ? <AnfitrionRapido key="rapido" ev={ev} invitados={invitados} />
        : activo === 'trivia' ? <AnfitrionTrivia key="trivia" ev={ev} invitados={invitados} />
        : activo === 'mimica' ? <AnfitrionMimica key="mimica" ev={ev} invitados={invitados} />
        : activo === 'papa' ? <AnfitrionPapa key="papa" ev={ev} invitados={invitados} />
        : activo === 'stop' ? <AnfitrionStop key="stop" ev={ev} invitados={invitados} />
        : <Anfitrion key="bingo" ev={ev} invitados={invitados} />}
      <RankingPlegado><ResumenAdmin ev={ev} /></RankingPlegado>
    </div>
  )
}
