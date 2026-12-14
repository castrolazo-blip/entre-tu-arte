import { telWa } from './whatsapp.js'

// Importar participantes desde la agenda del teléfono.
// Android (Chrome): selector nativo de contactos. iPhone: archivo .vcf compartido desde Contactos.

export const hayAgenda = () =>
  typeof navigator !== 'undefined' && 'contacts' in navigator && typeof navigator.contacts?.select === 'function'

const limpiar = s => String(s || '').replace(/\s+/g, ' ').trim()

// Teléfono legible: conserva + inicial y dígitos; 503 + 8 dígitos se deja en 8.
export function telLimpio(tel) {
  const t = String(tel || '').trim()
  const n = t.replace(/\D/g, '')
  if (!n) return ''
  if (n.length === 11 && n.startsWith('503')) return n.slice(3)
  return t.startsWith('+') ? `+${n}` : n
}

export async function elegirDeAgenda() {
  const lista = await navigator.contacts.select(['name', 'tel'], { multiple: true })
  return (lista || []).map(c => ({ nombre: limpiar(c.name?.[0]), telefono: telLimpio(c.tel?.[0]) }))
}

// Lee un .vcf (uno o varios contactos). Nombre de FN, o armado de N si falta.
export function leerVcf(texto) {
  const lineas = String(texto || '').replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n')
  const salida = []
  let actual = null
  for (const l of lineas) {
    const i = l.indexOf(':')
    if (i < 0) continue
    const clave = l.slice(0, i).toUpperCase()
    const valor = l.slice(i + 1).replace(/\\,/g, ',').replace(/\\;/g, ';').trim()
    const prop = clave.split(';')[0].replace(/^ITEM\d+\./, '')
    if (prop === 'BEGIN' && valor.toUpperCase() === 'VCARD') actual = { fn: '', n: '', tels: [] }
    else if (prop === 'END' && actual) {
      const nombre = limpiar(actual.fn || actual.n.split(';').slice(0, 2).reverse().join(' '))
      const tel = actual.tels.find(t => t.pref) || actual.tels.find(t => t.movil) || actual.tels[0]
      if (nombre || tel) salida.push({ nombre, telefono: telLimpio(tel?.valor) })
      actual = null
    } else if (actual && prop === 'FN') actual.fn = decodificar(clave, valor)
    else if (actual && prop === 'N') actual.n = decodificar(clave, valor)
    else if (actual && prop === 'TEL') actual.tels.push({ valor: valor.replace(/^tel:/i, ''), pref: /PREF/.test(clave), movil: /CELL|IPHONE|MOBILE/.test(clave) })
  }
  return salida
}

function decodificar(clave, valor) {
  if (!/QUOTED-PRINTABLE/.test(clave)) return valor
  try {
    const bytes = valor.replace(/=\n?$/g, '').split(/(=[0-9A-F]{2})/i).flatMap(p =>
      /^=[0-9A-F]{2}$/i.test(p) ? [parseInt(p.slice(1), 16)] : [...new TextEncoder().encode(p)])
    return new TextDecoder().decode(new Uint8Array(bytes))
  } catch { return valor }
}

// Marca repetidos contra la agenda actual (mismo teléfono o mismo nombre) y entre sí.
export function prepararContactos(nuevos, personas) {
  const tels = new Set(personas.map(p => telWa(p.telefono)).filter(Boolean))
  const nombres = new Set(personas.map(p => limpiar(p.nombre).toLowerCase()))
  const vistos = new Set()
  return nuevos.filter(c => c.nombre.length >= 2).map((c, i) => {
    const t = telWa(c.telefono)
    const clave = t || c.nombre.toLowerCase()
    const repetido = (t && tels.has(t)) || nombres.has(c.nombre.toLowerCase()) || vistos.has(clave)
    vistos.add(clave)
    return { ...c, id: i, repetido, elegido: !repetido }
  })
}
