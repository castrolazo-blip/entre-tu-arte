// Modo prueba: jugadores de mentira que viven en el teléfono del anfitrión (no usan la red).
export const NOMBRES_BOT = ['Bot Ana', 'Bot Beto', 'Bot Caro']
export const esBot = id => String(id).startsWith('bot-')
export const idBot = i => `bot-${i + 1}`

export const azar = () => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] / 4294967296 }
export const entre = (min, max) => Math.round(min + azar() * (max - min))

// Para comparar respuestas escritas: sin mayúsculas, tildes, espacios ni signos
export const normal = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9ñ]/g, '')
function distancia(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  }
  return d[a.length][b.length]
}
// ¿La respuesta escrita es la marca? Acepta errores pequeños de ortografía.
export function acierta(texto, marca) {
  const a = normal(texto), b = normal(marca)
  if (!a || !b) return false
  if (a === b) return true
  if (a.length >= 4 && (b.startsWith(a) || a.startsWith(b))) return Math.abs(a.length - b.length) <= 3
  return distancia(a, b) <= (b.length > 6 ? 2 : 1)
}

// Pista que contesta un bot: no sabe hablar, así que da la inicial y el largo
export function pistaDeBot(marca) {
  const letras = normal(marca).length
  return `No sé contestar eso, pero te ayudo: empieza con «${marca[0].toUpperCase()}» y tiene ${letras} letras.`
}
