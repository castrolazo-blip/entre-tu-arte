import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { listarObras } from '../catalogo/obrasService.js'
import TarjetaObra from '../../components/obras/TarjetaObra.jsx'
import TituloSeccion from '../../components/TituloSeccion.jsx'
import CargandoModulo from '../../components/CargandoModulo.jsx'
import { obrasNuevas } from '../../lib/loNuevo.js'

// "Lo nuevo": las obras de Entre tu Arte más recientes, de la última subida hacia atrás,
// agrupadas por cuándo se publicaron. Siempre muestra algo aunque no se haya subido nada este mes.
const DIA = 864e5

function grupo(fecha) {
  const dias = (Date.now() - new Date(fecha)) / DIA
  return dias <= 7 ? 'Esta semana' : dias <= 31 ? 'Este mes' : 'Recientes'
}

export default function LoNuevo() {
  const [obras, setObras] = useState(null)
  useEffect(() => { listarObras({ estado: 'publicas' }).then(setObras).catch(() => setObras([])) }, [])

  const grupos = useMemo(() => {
    const g = new Map()
    obrasNuevas(obras || [], 12).forEach(o => { const k = grupo(o.created_at); g.set(k, [...(g.get(k) || []), o]) })
    return [...g.entries()]
  }, [obras])

  return (
    <div className="contenedor pb-24 pt-28 md:pt-36">
      <TituloSeccion titulo="Lo nuevo">
        <p className="mt-4 max-w-xl text-gris">Las obras que acabamos de pintar y publicar. Pasa seguido: siempre hay algo nuevo en el taller.</p>
      </TituloSeccion>

      {!obras ? <CargandoModulo /> : !grupos.length ? (
        <p className="mt-10 text-gris">Pronto publicaremos nuevas obras. <Link to="/obras" className="font-semibold underline">Ver todas las obras</Link></p>
      ) : grupos.map(([titulo, lista]) => (
        <section key={titulo} className="mt-10">
          <h2 className="mb-5 flex items-center gap-2 text-xl font-bold tracking-tight"><Sparkles size={20} className="text-mostaza" />{titulo}<span className="text-base font-normal text-gris">· {lista.length} {lista.length === 1 ? 'obra' : 'obras'}</span></h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{lista.map(o => <TarjetaObra key={o.id} obra={o} />)}</div>
        </section>
      ))}

      {obras?.length > 0 && (
        <div className="mt-14 text-center">
          <Link to="/obras" className="btn-contorno inline-flex">Ver todas las obras</Link>
        </div>
      )}
    </div>
  )
}
