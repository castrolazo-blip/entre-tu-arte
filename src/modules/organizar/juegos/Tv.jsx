import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Volume2, VolumeX, Maximize } from 'lucide-react'
import { ui, Marca, useTituloApp } from '../marca.jsx'
import { modo, letra } from './bingo.js'
import { hablar, textoBola, useCodigoTv } from './canal.js'
import { useEstadoJuego, Comentario } from './Jugador.jsx'
import { Bola, Tablero, MiniFigura, Cartel, ElegirVoz } from './piezas.jsx'
import { useRestante, nombreDe, Reloj, TarjetaPista, Podio, Siguiente, GuiaTipos } from './JuegoMarca.jsx'
import { categoria, revelar } from './marcas.js'
import { FondoFoto } from '../FotoEvento.jsx'
import { juegoDe } from './catalogo.js'
import { TvImpostor } from './JuegoImpostor.jsx'
import { TvRapido } from './JuegoRapido.jsx'
import { TvStop } from './JuegoStop.jsx'
import { TvPapa } from './JuegoPapa.jsx'
import { TvMimica } from './JuegoMimica.jsx'

// Modo TV: se abre en el navegador de la tele (o una compu conectada). Solo mira y, si querés, canta.
export default function Tv() {
  useTituloApp('Modo TV')
  const [params, setParams] = useSearchParams()
  const eventoId = params.get('e')
  // Nombre de la fiesta para la bienvenida: viene en el enlace (o al conectar con código) y la tele lo recuerda
  const titulo = (() => {
    const t = params.get('t')
    try {
      if (t && eventoId) localStorage.setItem(`sno-tv-titulo-${eventoId}`, t)
      return t || (eventoId && localStorage.getItem(`sno-tv-titulo-${eventoId}`)) || ''
    } catch { return t || '' }
  })()
  const [sonido, setSonido] = useState(false)
  const sonidoRef = useRef(sonido)
  sonidoRef.current = sonido
  const previo = useRef({ n: null, banner: null })

  const { estado: s, canal } = useEstadoJuego(eventoId, {
    estado: e => {
      if (e.juego === 'mimica') {
        if (sonidoRef.current) {
          if (e.banner && e.banner.t !== previo.current.banner) hablar(e.banner.titulo, 'mujer')
          else if (e.fase === 'listo' && e.i !== previo.current.turno) hablar(`Turno de ${nombreDe(e, e.actual?.actor)}`, 'mujer')
        }
        previo.current = { banner: e.banner?.t || null, turno: e.fase === 'listo' ? e.i : previo.current.turno }
        return
      }
      if (e.juego === 'papa') {
        if (sonidoRef.current) {
          if (e.banner && e.banner.t !== previo.current.banner) hablar(e.banner.titulo, 'mujer')
          else if (e.fase === 'jugando' && e.ronda !== previo.current.ronda) hablar(`Ronda ${e.ronda}. ${e.categoria}`, 'mujer')
          else if (e.fase === 'quien' && previo.current.fase !== 'quien') hablar('¡Bum! ¿Quién tenía la pelota?', 'mujer')
        }
        previo.current = { banner: e.banner?.t || null, ronda: e.ronda, fase: e.fase }
        return
      }
      if (e.juego === 'stop') {
        if (sonidoRef.current) {
          if (e.banner && e.banner.t !== previo.current.banner) hablar(e.banner.titulo, 'mujer')
          else if (e.fase === 'escribir' && e.n !== previo.current.letra) hablar(`Letra ${e.letra}`, 'mujer')
          else if (e.stop && previo.current.stop !== e.stop.id) hablar(`¡Bachillerato Stop! Cinco segundos.`, 'mujer')
        }
        previo.current = { banner: e.banner?.t || null, letra: e.fase === 'escribir' ? e.n : previo.current.letra, stop: e.stop?.id || null }
        return
      }
      if (e.juego === 'impostor' || e.juego === 'rapido') {
        if (sonidoRef.current) {
          if (e.banner && e.banner.t !== previo.current.banner) hablar(e.banner.titulo, 'mujer')
          else if (e.turno && e.turno.n !== previo.current.turno) {
            hablar(e.juego === 'rapido' ? e.pregunta : e.fase === 'votacion' ? '¡A votar!' : e.fase === 'pistas' ? `Turno de ${nombreDe(e, e.turno.id)}` : '', 'mujer')
          }
        }
        previo.current = { banner: e.banner?.t || null, turno: e.turno?.n }
        return
      }
      if (e.juego === 'marca') {
        if (sonidoRef.current) {
          if (e.banner && e.banner.t !== previo.current.banner) hablar(e.banner.titulo, 'mujer')
          else if (e.turno && e.turno.n !== previo.current.turno) hablar(`Turno de ${nombreDe(e, e.turno.id)}`, 'mujer')
          else if (e.pista && e.pista.t !== previo.current.pista) hablar(`Pista. Contesta ${nombreDe(e, e.pista.de)}: ${e.pista.pregunta}`, 'mujer')
        }
        previo.current = { banner: e.banner?.t || null, turno: e.turno?.n, pista: e.pista?.t }
        return
      }
      const ultimo = e.cantados?.[e.cantados.length - 1]
      if (sonidoRef.current && e.voz !== 'no') {
        const personalidad = (e.cantor || 'educadito') !== 'no'
        if (e.banner && e.banner.t !== previo.current.banner) hablar(e.banner.tipo === 'gano' ? `¡Bingo! ${e.banner.titulo}` : personalidad && e.banner.frase ? `${e.banner.titulo} ${e.banner.frase}` : e.banner.titulo, e.voz)
        else if (ultimo && ultimo !== previo.current.n) hablar(e.comentario?.n === ultimo ? `${textoBola(ultimo)}. ${e.comentario.texto}` : textoBola(ultimo), e.voz)
      }
      previo.current = { n: ultimo, banner: e.banner?.t || null }
    },
  })
  useEffect(() => { window.speechSynthesis?.getVoices() }, [])

  const ultimo = s?.cantados?.[s.cantados.length - 1]
  return (
    <div className={`${ui.fondo} flex flex-col px-6 py-5 lg:px-10`}>
      <header className="relative z-20 flex items-center justify-between gap-4">
        <Marca chica />
        <div className="flex items-center gap-2">
          {eventoId && <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-semibold ${canal.conectado ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
            <span className={`h-2 w-2 rounded-full ${canal.conectado ? 'bg-emerald-500' : 'bg-amber-500'}`} />{canal.conectado ? 'En vivo' : 'Conectando…'}
          </span>}
          <button onClick={() => { setSonido(x => !x); if (!sonido) hablar('Sonido activado', s?.voz === 'hombre' ? 'hombre' : 'mujer') }} className={ui.btnMini}>
            {sonido ? <Volume2 size={14} /> : <VolumeX size={14} />}{sonido ? 'Voz en la TV' : 'Activar voz'}
          </button>
          <button onClick={() => document.documentElement.requestFullscreen?.()} className={ui.btnMini}><Maximize size={14} />Pantalla completa</button>
          {eventoId && <button onClick={() => setParams({}, { replace: true })} className={ui.btnMini}>🔄 Cambiar de fiesta</button>}
        </div>
      </header>

      {sonido && (!s || s.fase === 'config') && <div className="relative z-20 mx-auto mt-4 w-full max-w-xl"><ElegirVoz tipo={s?.voz === 'hombre' ? 'hombre' : 'mujer'} compacto /></div>}
      {!eventoId ? <Emparejar alConectar={(e, t) => setParams(t ? { e, t } : { e }, { replace: true })} />
        : !s || s.fase === 'config' ? <Bienvenida eventoId={eventoId} titulo={s?.evento || titulo} s={s} />
        : s?.juego === 'marca' ? <TvMarca s={s} />
        : s?.juego === 'impostor' ? <TvImpostor s={s} />
        : s?.juego === 'rapido' ? <TvRapido s={s} />
        : s?.juego === 'stop' ? <TvStop s={s} />
        : s?.juego === 'papa' ? <TvPapa s={s} sonido={sonido} />
        : s?.juego === 'mimica' ? <TvMimica s={s} />
        : (
          <div className="mt-6 grid flex-1 items-center gap-10 lg:grid-cols-[auto,1fr]">
            <div className="flex flex-col items-center gap-6">
              <Bola n={ultimo} grande />
              <div className="flex items-center gap-4 text-2xl font-bold"><MiniFigura id={s.modo} tam={16} />{modo(s.modo).nombre}</div>
              {s.premio && <p className="text-2xl font-bold text-[color:var(--sno-acento-2)]">Premio: {s.premio}</p>}
              <p className="text-xl text-slate-500">{s.cantados.length} de 75 · {s.cantados.slice(-5, -1).reverse().map(n => `${letra(n)}${n}`).join('  ')}</p>
            </div>
            <div>
              <Tablero cantados={s.cantados} grande />
              {s.fase === 'jugando' && s.comentario && s.comentario.n === ultimo && <Comentario texto={s.comentario.texto} grande />}
              {s.fase === 'fin' && <p className="mt-8 text-center text-5xl font-black">🏆 Ganó {s.ganador?.nombre}</p>}
            </div>
          </div>
        )}
      {s && <Cartel banner={s.banner} premio={s.premio} cerrable={false} grande />}
    </div>
  )
}

// Adivina la marca en la tele: turno, reloj, pista y quiénes ya adivinaron (nunca la marca de quien juega)
function TvMarca({ s }) {
  const seg = useRestante(s)
  if (s.fase === 'config') {
    return (
      <div className="m-auto text-center">
        <p className="text-[110px] leading-none">🏷️</p>
        <h1 className="mt-6 text-[64px] font-black leading-none tracking-[-0.04em]">Adivina la marca</h1>
        <p className="mt-3 text-[30px] font-bold text-[color:var(--sno-acento-2)]">{categoria(s.categoria).nombre}</p>
        <p className="mt-8 text-2xl text-slate-500">Abrí tu enlace en el teléfono y tocá <b className="text-white">🎮 Juegos</b></p>
        {s.jugadores?.length > 0 && <p className="mx-auto mt-6 max-w-4xl text-xl text-slate-400">En la sala: {s.jugadores.map(j => j.nombre).join(' · ')}</p>}
      </div>
    )
  }
  return (
    <div className="mt-6 grid flex-1 items-center gap-10 lg:grid-cols-[1fr,1fr]">
      <div className="space-y-8 text-center">
        {s.fase === 'jugando' && s.siguiente ? <Siguiente s={s} grande /> : s.fase === 'jugando' ? <>
          <p className="text-3xl font-bold uppercase tracking-[0.18em] text-slate-500">Ronda {s.ronda}{s.enPausa ? ' · ⏸️ en pausa' : ''}</p>
          <p className="text-[88px] font-black leading-none tracking-[-0.04em]">Turno de {nombreDe(s, s.turno.id)}</p>
          <Reloj seg={seg} grande />
          <TarjetaPista s={s} grande />
        </> : <Podio s={s} grande />}
      </div>
      <div className="space-y-6">
      {s.fase === 'jugando' && !s.siguiente && <GuiaTipos s={s} id={s.turno.id} grande />}
      <div className="grid grid-cols-2 gap-4">
        {s.orden.map(id => {
          const a = s.adivinaron.find(x => x.id === id)
          const turno = s.fase === 'jugando' && !s.siguiente && s.turno?.id === id
          return (
            <div key={id} className={`rounded-3xl border-4 p-5 ${turno ? 'border-[color:var(--sno-acento)] bg-[color:var(--sno-acento-fondo)]' : 'border-white/10'}`}>
              <p className="text-4xl font-black">{nombreDe(s, id)}</p>
              <p className="mt-1 text-2xl text-slate-400">{a ? `✅ ${revelar(s.marcas[id])}` : s.fase === 'fin' ? `🐢 ${revelar(s.marcas[id])}` : turno ? '🤔 Preguntando…' : '❓'}</p>
            </div>
          )
        })}
      </div>
      </div>
    </div>
  )
}

// Tele sin evento (entretuarte.com/tv): muestra un código para conectarla desde el teléfono del anfitrión
// Pantalla de bienvenida: la foto del evento de fondo y «¡Bienvenidos!» con el nombre de la fiesta.
// Sale siempre que no hay un juego en curso; abajo, qué juego sigue y quién ya está en la sala.
function Bienvenida({ eventoId, titulo, s }) {
  const j = s && juegoDe(s.juego || 'bingo')
  return (
    <>
      <div className="fixed inset-0 z-0"><FondoFoto eventoId={eventoId} /></div>
      <div className="relative z-10 m-auto flex w-full max-w-6xl flex-col items-center px-4 text-center [text-shadow:0_4px_30px_rgba(0,0,0,0.6)]">
        <p className="text-[40px] font-bold uppercase tracking-[0.3em] text-[color:var(--sno-acento-2)]">Bienvenidos</p>
        <h1 className="mt-4 text-[96px] font-black leading-[0.95] tracking-[-0.04em] text-[#ffffff]">{titulo ? `a ${titulo}` : '¡A la fiesta!'}</h1>
        {j && (
          <div className="mt-12 rounded-full border border-white/20 bg-black/40 px-8 py-4 text-[26px] font-semibold text-[#ffffff] backdrop-blur [text-shadow:none]">
            {j.emoji} Próximo juego: <b>{j.titulo}</b> · abrí tu enlace y tocá <b>🎮 Juegos</b>
          </div>
        )}
        {s?.jugadores?.length > 0 && <p className="mt-6 max-w-5xl text-[22px] text-white/80">En la sala: {s.jugadores.map(x => x.nombre).join(' · ')}</p>}
      </div>
    </>
  )
}

function Emparejar({ alConectar }) {
  const codigo = useCodigoTv(true, alConectar)
  return (
    <div className="m-auto text-center">
      <p className="text-[64px] leading-none">📺</p>
      <h1 className="mt-5 text-[44px] font-black leading-none tracking-[-0.03em]">Conectá esta tele</h1>
      <p className="mx-auto mt-4 max-w-3xl text-2xl text-slate-400">En tu teléfono: <b className="text-white">🎮 Juegos</b> › <b className="text-white">Sí, hay TV</b> › <b className="text-white">Conectar TV</b> y escribí este código:</p>
      <p className="mt-8 font-black tabular-nums leading-none tracking-[0.25em] text-[color:var(--sno-acento-2)] text-[150px]">{codigo || '····'}</p>
      <p className="mt-6 text-xl text-slate-500">Dejá esta pantalla abierta. Se conecta sola.</p>
    </div>
  )
}
