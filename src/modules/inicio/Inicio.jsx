import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Camera } from 'lucide-react'
import { PILARES } from '../nosotros/concepto.js'
import HeroPortadas from './HeroPortadas.jsx'
import BannerDestacadas from './BannerDestacadas.jsx'
import AccesosRapidos from './AccesosRapidos.jsx'
import { obrasNuevas } from '../../lib/loNuevo.js'
import { listarPortadasPublicas } from './portadasService.js'
import { listarObras } from '../catalogo/obrasService.js'
import TituloSeccion from '../../components/TituloSeccion.jsx'
import FondoImagen from '../../components/FondoImagen.jsx'
import { precio } from '../../lib/formato.js'
import { useConfig } from '../../context/ConfigContext.jsx'
import { leerOrden, ordenarObras } from '../../lib/ordenObras.js'

export default function Inicio() {
  const { cfg } = useConfig()
  const [obras, setObras] = useState([])
  const [portadas, setPortadas] = useState([])

  useEffect(() => {
    listarObras({ limite: 300 }).then(setObras).catch(() => setObras([]))
    listarPortadasPublicas().then(setPortadas)
  }, [])

  const ordenadas = useMemo(() => ordenarObras(obras, leerOrden(cfg)), [obras, cfg])
  const enVenta = useMemo(() => ordenadas.filter(o => o.estadoEfectivo !== 'vendida'), [ordenadas])
  const destacadas = useMemo(() => enVenta.filter(o => o.destacada).sort((a, b) => (a.orden_destacada ?? 999) - (b.orden_destacada ?? 999)), [enVenta])
  const vendidas = useMemo(() => { const v = ordenadas.filter(o => o.estadoEfectivo === 'vendida'); return [...v.filter(o => o.fotoReal), ...v.filter(o => !o.fotoReal)].slice(0, 4) }, [ordenadas])
  // Primero las obras con foto real; las del sitio anterior (ficha con texto) al final
  const recientes = useMemo(() => [...enVenta.filter(o => o.fotoReal), ...enVenta.filter(o => !o.fotoReal)].slice(0, 10), [enVenta])
  const nuevas = useMemo(() => obrasNuevas(obras.filter(o => o.fotoReal), 6).slice(0, 8), [obras])
  const conFotoReal = useMemo(() => obras.filter(o => o.fotoReal), [obras])

  // Sin portadas configuradas: se usan las fotos de las destacadas (o de las más recientes)
  const slides = portadas.length ? portadas
    : ((destacadas.filter(o => o.fotoReal).length ? destacadas.filter(o => o.fotoReal) : enVenta.filter(o => o.fotoReal)).length
        ? (destacadas.filter(o => o.fotoReal).length ? destacadas.filter(o => o.fotoReal) : enVenta.filter(o => o.fotoReal))
        : enVenta).filter(o => o.foto).slice(0, 3)
        .map(o => ({ id: o.id, imagen_url: o.foto, boton_texto: 'Ver las obras', boton_enlace: '/obras' }))

  const ambiente = enVenta.find(o => o.fotos?.some(f => f.rol === 'ambiente'))?.fotos.find(f => f.rol === 'ambiente')
  const fotoAmbiente = ambiente?.url || conFotoReal[0]?.foto || enVenta[0]?.foto

  return (
    <>
      <HeroPortadas portadas={slides} />
      <AccesosRapidos />
      <BannerDestacadas obras={destacadas} />

      {/* Lo nuevo: las últimas obras subidas */}
      {nuevas.length > 0 && (
        <section aria-labelledby="titulo-lo-nuevo" className="bg-crema-clara pt-12 md:pt-20">
          <div className="contenedor mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-[13px] font-bold uppercase tracking-[0.14em] text-gris">Recién salidas del taller</p>
              <h2 id="titulo-lo-nuevo" className="text-[34px] font-medium tracking-[-0.04em] md:text-[44px]">Lo nuevo</h2>
            </div>
            <Link to="/lo-nuevo" className="text-base font-semibold underline decoration-mostaza decoration-[3px] underline-offset-[6px]">Ver lo nuevo</Link>
          </div>
          <div className="sin-scroll flex snap-x snap-mandatory scroll-pl-5 gap-4 overflow-x-auto px-5 pb-2 md:scroll-pl-10 md:gap-6 md:px-[max(2.5rem,calc((100vw-1360px)/2+2.5rem))]">
            {nuevas.map(o => (
              <Link key={o.id} to={`/obra/${o.id}`} className="w-[58vw] max-w-[260px] shrink-0 snap-start md:w-[240px]">
                <span className="relative block aspect-square overflow-hidden rounded-[22px] bg-[#ece7df]">
                  {o.foto && <img src={o.fotoMini || o.foto} alt={o.titulo} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-4 drop-shadow-[0_12px_16px_rgba(23,22,20,0.25)]" />}
                  <span className="absolute left-3 top-3 rounded-full bg-mostaza px-3 py-1 text-xs font-bold">Nuevo</span>
                </span>
                <span className="mt-3 block truncate text-base font-semibold tracking-tight">{o.titulo}</span>
                <span className="block text-sm text-gris">{[precio(o.precio), o.medidasTexto].filter(Boolean).join(' · ') || 'Ver detalles'}</span>
              </Link>
            ))}
            <Link to="/lo-nuevo" className="flex w-36 shrink-0 snap-start flex-col items-center justify-center gap-3 rounded-[22px] border-2 border-dashed border-crema-borde text-sm font-semibold">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-tinta text-white"><ArrowRight size={20} /></span>Ver todo
            </Link>
          </div>
        </section>
      )}

      {/* Disponibles: galería limpia que se desliza, solo las obras */}
      <section id="obras" className="bg-crema-clara py-16 md:py-24">
        <div className="contenedor">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <TituloSeccion titulo="Disponibles ahora" />
            <Link to="/obras" className="text-base font-semibold underline decoration-mostaza decoration-[3px] underline-offset-[6px]">Ver todas las obras</Link>
          </div>
        </div>
        {recientes.length ? (
          <div className="sin-scroll flex snap-x snap-mandatory scroll-pl-5 gap-4 overflow-x-auto px-5 pb-2 md:scroll-pl-10 md:gap-6 md:px-[max(2.5rem,calc((100vw-1360px)/2+2.5rem))]">
            {recientes.map(o => (
              <Link key={o.id} to={`/obra/${o.id}`} className="w-[72vw] max-w-[320px] shrink-0 snap-start md:w-[300px]">
                <span className="relative block aspect-[4/5] overflow-hidden rounded-[22px] bg-[#ece7df]">
                  {o.foto && <img src={o.fotoMini || o.foto} alt={o.titulo} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-5 drop-shadow-[0_12px_16px_rgba(23,22,20,0.25)]" />}
                </span>
                <span className="mt-3 block truncate text-lg font-semibold tracking-tight">{o.titulo}</span>
                <span className="block text-sm text-gris">{[precio(o.precio), o.medidasTexto].filter(Boolean).join(' · ') || 'Ver detalles'}</span>
              </Link>
            ))}
            <Link to="/obras" className="flex w-40 shrink-0 snap-start flex-col items-center justify-center gap-3 rounded-[22px] border-2 border-dashed border-crema-borde text-sm font-semibold">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-tinta text-white"><ArrowRight size={20} /></span>Ver todas
            </Link>
          </div>
        ) : <p className="contenedor text-gris">Pronto publicaremos nuevas obras.</p>}

        <div className="contenedor">
          <Link to="/asesoria" className="relative mt-10 block h-72 overflow-hidden rounded-[26px] text-white shadow-[0_24px_44px_-28px_rgba(23,22,20,0.8)] md:mt-14 md:h-80 md:rounded-[34px]">
            {fotoAmbiente && <img src={fotoAmbiente} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />}
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#3a2c1e]/95 via-[#3a2c1e]/75 to-[#3a2c1e]/10 md:via-[#3a2c1e]/60" />
            <span className="relative flex h-full flex-col justify-between p-6 md:px-14 md:py-10">
              <span className="block max-w-sm md:max-w-xl">
                <span className="block text-[13px] font-bold uppercase tracking-[0.14em] text-mostaza">Asesoría gratis</span>
                <span className="mt-2 block text-[28px] font-medium leading-[1.05] tracking-[-0.035em] md:text-[40px]">¿Cómo se vería en tu pared?</span>
                <span className="mt-3 block text-[15px] leading-relaxed text-white/90 md:text-lg">Envíanos una foto de tu pared y te mostramos el cuadro ideal en tu espacio.</span>
              </span>
              <span className="flex h-12 items-center gap-2 self-start rounded-full bg-mostaza px-5 text-[15px] font-bold text-tinta md:h-14 md:px-6 md:text-base">
                <Camera size={19} />Subir foto de mi pared
              </span>
            </span>
          </Link>
        </div>
      </section>

      {/* Nuestra historia: el concepto en pocas palabras */}
      <section className="contenedor py-16 md:py-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-[13px] font-bold uppercase tracking-[0.16em] text-gris">Nuestra historia</p>
            <h2 className="mt-3 text-[34px] font-medium leading-[1.02] tracking-[-0.04em] md:text-[54px]">Arte decorativo que <em className="font-bold">se adapta a ti</em></h2>
            <p className="mt-4 text-[17px] leading-relaxed text-gris md:text-lg">{cfg.nos_resumen}</p>
          </div>
          <Link to="/nosotros" className="font-semibold underline decoration-mostaza decoration-[3px] underline-offset-[6px]">Conoce nuestra historia</Link>
        </div>
        <div className="mt-8 grid gap-3 md:grid-cols-3">
          {PILARES.map(({ Icono, titulo, texto }) => (
            <div key={titulo} className="flex gap-4 rounded-[24px] bg-white p-5 md:block md:p-7">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-mostaza text-tinta"><Icono size={22} /></span>
              <span className="block md:mt-4"><span className="block text-lg font-semibold md:text-xl">{titulo}</span><span className="mt-1 block text-[15px] text-gris">{texto}</span></span>
            </div>
          ))}
        </div>
        {cfg.nos_cierre && <p className="mt-8 text-center text-[22px] font-semibold italic tracking-tight md:text-[28px]"><span className="bg-[linear-gradient(transparent_60%,#e8b627_60%)]">{cfg.nos_cierre}</span></p>}
      </section>

      {vendidas.length > 0 && (
        <FondoImagen imagen={vendidas[0]?.fotoMini || vendidas[0]?.foto} velo="claro" difuminado={20} className="py-16 md:py-24">
          <div className="contenedor">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-[34px] font-medium tracking-[-0.04em] md:text-[54px]">También <em className="font-bold">por pedido</em></h2>
                <p className="mt-2 text-gris md:text-lg">¿Te gustó una? El artista la vuelve a pintar para ti, también a tu medida.</p>
              </div>
              <Link to="/por-pedido" className="font-semibold underline decoration-mostaza decoration-[3px] underline-offset-[6px]">Ver obras por pedido</Link>
            </div>
            <div className="sin-scroll -mx-5 flex gap-4 overflow-x-auto px-5 md:mx-0 md:grid md:grid-cols-4 md:px-0">
              {vendidas.map(o => (
                <Link key={o.id} to={`/obra/${o.id}`} className="w-52 shrink-0 md:w-auto">
                  <span className="relative block aspect-[4/3] overflow-hidden rounded-3xl bg-[#ece7df]">
                    {o.foto && <img src={o.fotoMini || o.foto} alt={`${o.titulo}, por pedido`} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-contain p-3" />}
                    <span className="absolute left-3.5 top-3.5 rounded-full bg-mostaza px-3 py-1.5 text-[11px] font-bold tracking-wider text-tinta">POR PEDIDO</span>
                  </span>
                  <span className="mt-3 block text-lg font-semibold">{o.titulo}</span>
                  <span className="block text-sm text-gris">{precio(o.precio) ? `${precio(o.precio)} · ` : ''}Pedir la mía →</span>
                </Link>
              ))}
              {/* Al final de la fila (en celular): ver todas las obras por pedido */}
              <Link to="/por-pedido" className="flex aspect-[4/3] w-40 shrink-0 flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-crema-borde bg-white/40 text-sm font-semibold md:hidden">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-tinta text-white"><ArrowRight size={20} /></span>Ver todas
              </Link>
            </div>
          </div>
        </FondoImagen>
      )}

      <FondoImagen imagen={fotoAmbiente} velo="medio" difuminado={4} className="py-16 md:py-28">
        <div className="contenedor flex flex-wrap gap-5 md:gap-6">
          <div className="flex min-w-0 flex-[1_1_420px] flex-col rounded-[26px] bg-mostaza p-7 text-tinta md:rounded-[34px] md:p-12">
            <h2 className="text-[30px] font-semibold leading-[1.02] tracking-[-0.035em] md:text-[44px]">¿No sabes cuál va en tu pared?</h2>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed md:text-lg">Sube una foto con las medidas. Te recomendamos la obra, el tamaño ideal y coordinamos la instalación.</p>
            <Link to="/asesoria" className="btn-oscuro mt-7 self-start"><Camera size={20} />Subir foto de mi pared</Link>
          </div>
          <div className="min-w-0 flex-[1.3_1_520px] rounded-[26px] bg-tinta p-7 text-white md:rounded-[34px] md:p-12">
            <p className="text-[13px] font-bold uppercase tracking-[0.14em] text-mostaza">Nuestros artistas</p>
            <h2 className="mt-3 text-[30px] font-medium leading-[1.02] tracking-[-0.035em] md:text-[44px]">{cfg.art_titulo}</h2>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-white/80 md:text-[17px]">{cfg.nos_texto}</p>
            <Link to="/artistas" className="btn-primario mt-7">Conocer a los artistas <ArrowRight size={20} /></Link>
          </div>
        </div>
      </FondoImagen>
    </>
  )
}
