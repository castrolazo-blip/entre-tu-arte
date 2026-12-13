import { zipSync } from 'fflate'

// «Guardar en mi teléfono»: en el celular abre el menú de compartir con las imágenes
// (desde ahí: «Guardar imagen» las manda a la galería). En computadora, descarga.
async function aArchivos(urls) {
  return Promise.all(urls.map(async (u, i) => {
    const b = await (await fetch(u)).blob()
    return new File([b], `foto-${String(i + 1).padStart(2, '0')}.jpg`, { type: b.type || 'image/jpeg' })
  }))
}

function descargar(blob, nombre) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = nombre
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export async function guardarEnTelefono(urls, titulo = 'Fotos') {
  const archivos = await aArchivos(urls)
  if (navigator.canShare?.({ files: archivos })) {
    try { await navigator.share({ files: archivos, title: titulo }); return 'compartido' }
    catch (e) { if (e?.name === 'AbortError') return 'cancelado' }
  }
  if (archivos.length === 1) { descargar(archivos[0], archivos[0].name); return 'descargado' }
  await descargarZip(urls, titulo)
  return 'descargado'
}

// Todas en un .zip (para computadora o para el organizador)
export async function descargarZip(urls, titulo = 'Fotos') {
  const archivos = await aArchivos(urls)
  const entradas = {}
  for (const f of archivos) entradas[f.name] = new Uint8Array(await f.arrayBuffer())
  const zip = zipSync(entradas, { level: 0 })
  descargar(new Blob([zip], { type: 'application/zip' }), `${titulo.replace(/[^\p{L}\p{N} ]/gu, '').trim() || 'fotos'}.zip`)
}
