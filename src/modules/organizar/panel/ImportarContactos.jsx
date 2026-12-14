import { useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { BookUser, Check, FileUp, Loader2, X } from 'lucide-react'
import { ui } from '../marca.jsx'
import { guardarPersona, mensajeError } from '../servicio.js'
import { hayAgenda, elegirDeAgenda, leerVcf, prepararContactos } from '../contactos.js'

// Botón «Agregar desde contactos»: elige de la agenda (Android) o de un .vcf (iPhone),
// muestra la lista para confirmar y guarda solo los que no estaban.
export default function ImportarContactos({ personas, onAgregados, className = '' }) {
  const [lista, setLista] = useState(null)
  const [guardando, setGuardando] = useState(false)
  const [ayuda, setAyuda] = useState(false)
  const archivo = useRef(null)

  function mostrar(contactos) {
    const prep = prepararContactos(contactos, personas)
    if (!prep.length) { toast.error('No encontré contactos con nombre'); return }
    setLista(prep)
  }

  async function abrirAgenda() {
    if (!hayAgenda()) { setAyuda(true); return }
    try { mostrar(await elegirDeAgenda()) }
    catch (e) { if (e?.name !== 'AbortError' && e?.name !== 'InvalidStateError') toast.error('No se pudo abrir la agenda') }
  }

  async function leerArchivo(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setAyuda(false)
    try { mostrar(leerVcf(await f.text())) }
    catch { toast.error('No se pudo leer el archivo') }
  }

  const alternar = id => setLista(l => l.map(c => (c.id === id ? { ...c, elegido: !c.elegido } : c)))
  const elegidos = (lista || []).filter(c => c.elegido)

  async function guardar() {
    setGuardando(true)
    const creados = []
    try {
      for (const c of elegidos) creados.push(await guardarPersona({ nombre: c.nombre.slice(0, 80), telefono: c.telefono ? c.telefono.slice(0, 30) : null }))
      toast.success(creados.length === 1 ? `${creados[0].nombre.split(' ')[0]} agregado` : `${creados.length} participantes agregados`)
      setLista(null)
    } catch (e) { toast.error(mensajeError(e)) }
    finally {
      setGuardando(false)
      if (creados.length) onAgregados(creados)
    }
  }

  return (
    <>
      <div className={`flex flex-wrap items-center gap-2 ${className}`}>
        <button type="button" onClick={abrirAgenda} className={ui.btnSuave}><BookUser size={18} />Agregar desde contactos</button>
        {hayAgenda() && <button type="button" onClick={() => archivo.current?.click()} className={ui.btnMini}><FileUp size={14} />Archivo .vcf</button>}
        <input ref={archivo} type="file" accept=".vcf,text/vcard,text/x-vcard" onChange={leerArchivo} className="hidden" data-vcf />
      </div>

      {(ayuda || lista) && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center" onClick={() => !guardando && (setAyuda(false), setLista(null))}>
          <div className={`${ui.tarjeta} flex max-h-[85vh] w-full max-w-md flex-col`} onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold">{lista ? 'Elegí a quiénes agregar' : 'Desde tus contactos'}</h2>
              <button type="button" disabled={guardando} onClick={() => { setAyuda(false); setLista(null) }} className="rounded-full p-1 text-slate-400 hover:bg-slate-100" aria-label="Cerrar"><X size={20} /></button>
            </div>

            {!lista && (
              <div className="space-y-3 text-sm text-slate-600">
                <p>Este navegador no deja abrir la agenda directamente (pasa en iPhone). Hacelo así:</p>
                <ol className="list-decimal space-y-1 pl-5">
                  <li>Abrí <b>Contactos</b> y entrá al contacto.</li>
                  <li>Tocá <b>Compartir contacto</b> → <b>Guardar en Archivos</b>.</li>
                  <li>Volvé aquí y elegí ese archivo <b>.vcf</b>.</li>
                </ol>
                <p className="text-[13px] text-slate-500">Para varios a la vez: en Contactos, tocá «Listas» o mantené presionado para seleccionar varios y compartí todos juntos.</p>
                <button type="button" onClick={() => archivo.current?.click()} className={`${ui.btn} w-full`}><FileUp size={18} />Elegir archivo .vcf</button>
              </div>
            )}

            {lista && (
              <>
                <div className="-mx-1 flex-1 space-y-1 overflow-y-auto px-1">
                  {lista.map(c => (
                    <button type="button" key={c.id} disabled={c.repetido} onClick={() => alternar(c.id)}
                      className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${c.repetido ? 'opacity-50' : c.elegido ? 'bg-teal-50' : 'hover:bg-slate-50'}`}>
                      <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-lg border-2 ${c.elegido ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300'}`}>{c.elegido && <Check size={14} strokeWidth={3} />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{c.nombre}</span>
                        <span className="block text-[13px] text-slate-400">{c.repetido ? 'Ya está en participantes' : c.telefono || 'Sin teléfono'}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <button type="button" disabled={!elegidos.length || guardando} onClick={guardar} className={`${ui.btn} mt-3 w-full`}>
                  {guardando && <Loader2 size={18} className="animate-spin" />}
                  {elegidos.length ? `Agregar ${elegidos.length}` : 'Elegí al menos uno'}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </>
  )
}
