import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Volume2, VolumeX, Maximize } from 'lucide-react'
import { ui, Marca, useTituloApp } from '../marca.jsx'
import { modo, letra } from './bingo.js'
import { hablar, textoBola } from './canal.js'
import { useEstadoJuego } from './Jugador.jsx'
import { Bola, Tablero, MiniFigura, Cartel } from './piezas.jsx'

// Modo TV: se abre en el navegador de la tele (o una compu conectada). Solo mira y, si querés, canta.
export default function Tv() {
  useTituloApp('Modo TV')
  const [params] = useSearchParams()
  const eventoId = params.get('e')
  const [sonido, setSonido] = useState(false)
  const sonidoRef = useRef(sonido)
  sonidoRef.current = sonido
  const previo = useRef({ n: null, banner: null })

  const { estado: s, canal } = useEstadoJuego(eventoId, {
    estado: e => {
      const ultimo = e.cantados?.[e.cantados.length - 1]
      if (sonidoRef.current && e.voz !== 'no') {
        if (e.banner && e.banner.t !== previo.current.banner) hablar(e.banner.tipo === 'gano' ? `¡Bingo! ${e.banner.titulo}` : e.banner.titulo, e.voz)
        else if (ultimo && ultimo !== previo.current.n) hablar(textoBola(ultimo), e.voz)
      }
      previo.current = { n: ultimo, banner: e.banner?.t || null }
    },
  })
  useEffect(() => { window.speechSynthesis?.getVoices() }, [])

  const ultimo = s?.cantados?.[s.cantados.length - 1]
  return (
    <div className={`${ui.fondo} flex flex-col px-6 py-5 lg:px-10`}>
      <header className="flex items-center justify-between gap-4">
        <Marca chica />
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold ${canal.conectado ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
            <span className={`h-2 w-2 rounded-full ${canal.conectado ? 'bg-emerald-500' : 'bg-amber-500'}`} />{canal.conectado ? 'En vivo' : 'Conectando…'}
          </span>
          <button onClick={() => { setSonido(x => !x); if (!sonido) hablar('Sonido activado', s?.voz === 'hombre' ? 'hombre' : 'mujer') }} className={ui.btnMini}>
            {sonido ? <Volume2 size={14} /> : <VolumeX size={14} />}{sonido ? 'Voz en la TV' : 'Activar voz'}
          </button>
          <button onClick={() => document.documentElement.requestFullscreen?.()} className={ui.btnMini}><Maximize size={14} />Pantalla completa</button>
        </div>
      </header>

      {!eventoId ? <p className="m-auto text-xl text-slate-500">Falta el evento en el enlace.</p>
        : !s || s.fase === 'config' ? (
          <div className="m-auto text-center">
            <p className="text-[110px] leading-none">🎱</p>
            <h1 className="mt-6 text-[64px] font-black leading-none tracking-[-0.04em]">Bingo</h1>
            <p className="mt-2 text-[32px] font-bold text-[color:var(--sno-acento-2)]">El que se duerme pierde</p>
            {s && <div className="mt-8 flex items-center justify-center gap-4 text-2xl text-slate-500"><MiniFigura id={s.modo} tam={18} />{modo(s.modo).nombre}</div>}
            <p className="mt-8 text-2xl text-slate-500">Abrí tu enlace en el teléfono y tocá <b className="text-white">🎮 Juegos</b></p>
            {s?.jugadores?.length > 0 && <p className="mx-auto mt-6 max-w-4xl text-xl text-slate-400">En la sala: {s.jugadores.map(j => j.nombre).join(' · ')}</p>}
          </div>
        ) : (
          <div className="mt-6 grid flex-1 items-center gap-10 lg:grid-cols-[auto,1fr]">
            <div className="flex flex-col items-center gap-6">
              <Bola n={ultimo} grande />
              <div className="flex items-center gap-4 text-2xl font-bold"><MiniFigura id={s.modo} tam={16} />{modo(s.modo).nombre}</div>
              {s.premio && <p className="text-2xl font-bold text-[color:var(--sno-acento-2)]">Premio: {s.premio}</p>}
              <p className="text-xl text-slate-500">{s.cantados.length} de 75 · {s.cantados.slice(-5, -1).reverse().map(n => `${letra(n)}${n}`).join('  ')}</p>
            </div>
            <div>
              <Tablero cantados={s.cantados} grande />
              {s.fase === 'fin' && <p className="mt-8 text-center text-5xl font-black">🏆 Ganó {s.ganador?.nombre}</p>}
            </div>
          </div>
        )}
      {s && <Cartel banner={s.banner} premio={s.premio} cerrable={false} grande />}
    </div>
  )
}
