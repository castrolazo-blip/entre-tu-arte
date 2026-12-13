// Bingo «El que se duerme pierde» · lógica pura (sin red ni pantallas)
// Cartón 5×5 con los 75 números: B 1-15 · I 16-30 · N 31-45 · G 46-60 · O 61-75; el centro es libre (0).
// Cada cartón sale de la semilla de la partida + el id de la persona: el anfitrión puede rehacer
// el cartón de cualquiera sin que nadie se lo mande.

export const LETRAS = 'BINGO'
export const letra = n => LETRAS[Math.floor((n - 1) / 15)]

// Generador pseudoaleatorio con semilla (mulberry32 sobre un hash del texto)
function hash(texto) {
  let h = 1779033703 ^ texto.length
  for (let i = 0; i < texto.length; i++) { h = Math.imul(h ^ texto.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19) }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0 }
}
function azarCon(semilla) {
  let a = hash(semilla)()
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// carton[fila][columna]
export function carton(semilla, personaId) {
  const azar = azarCon(`${semilla}:${personaId}`)
  const columnas = [0, 1, 2, 3, 4].map(c => {
    const nums = Array.from({ length: 15 }, (_, i) => c * 15 + i + 1)
    for (let i = nums.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [nums[i], nums[j]] = [nums[j], nums[i]] }
    return nums.slice(0, 5).sort((x, y) => x - y)
  })
  return [0, 1, 2, 3, 4].map(f => [0, 1, 2, 3, 4].map(c => (f === 2 && c === 2 ? 0 : columnas[c][f])))
}

// Bolsa con los 75 números en orden aleatorio real (crypto): nunca se repiten
export function bolsaNueva() {
  const nums = Array.from({ length: 75 }, (_, i) => i + 1)
  const r = new Uint32Array(nums.length)
  crypto.getRandomValues(r)
  for (let i = nums.length - 1; i > 0; i--) { const j = r[i] % (i + 1); [nums[i], nums[j]] = [nums[j], nums[i]] }
  return nums
}

export function semillaNueva() {
  const r = new Uint32Array(2)
  crypto.getRandomValues(r)
  return `${r[0].toString(36)}${r[1].toString(36)}`
}

// Modalidades: cada una es una lista de figuras posibles; basta completar una
const R = [0, 1, 2, 3, 4]
const fila = f => R.map(c => [f, c])
const col = c => R.map(f => [f, c])
const diag1 = R.map(i => [i, i])
const diag2 = R.map(i => [i, 4 - i])
export const MODOS = [
  { id: 'lleno', nombre: 'Tablero lleno', figuras: [R.flatMap(f => fila(f))] },
  { id: 'L', nombre: 'Letra L', figuras: [[...col(0), ...fila(4)]] },
  { id: 'X', nombre: 'Letra X', figuras: [[...diag1, ...diag2]] },
  { id: 'horizontal', nombre: 'Línea horizontal', figuras: R.map(fila) },
  { id: 'vertical', nombre: 'Línea vertical', figuras: R.map(col) },
  { id: 'esquinas', nombre: '4 esquinas', figuras: [[[0, 0], [0, 4], [4, 0], [4, 4]]] },
  { id: 'cruz', nombre: 'Cruz', figuras: [[...fila(2), ...col(2)]] },
  { id: 'diagonal', nombre: 'Diagonal', figuras: [diag1, diag2] },
]
export const modo = id => MODOS.find(m => m.id === id) || MODOS[0]

// Celdas a dibujar en la miniatura de la figura (la primera figura de la modalidad)
export function celdasFigura(id) {
  const m = modo(id)
  const s = new Set()
  // Las de una sola línea muestran ejemplo; las demás, la figura completa
  for (const [f, c] of m.figuras[0]) s.add(`${f}-${c}`)
  return s
}

// ¿El cartón ya completó la figura con los números cantados?
export function completo(cart, cantados, modoId) {
  const set = cantados instanceof Set ? cantados : new Set(cantados)
  return modo(modoId).figuras.some(fig => fig.every(([f, c]) => cart[f][c] === 0 || set.has(cart[f][c])))
}

// Frases con humor (neutras). {n} = nombre.
export const FRASES_DORMIDO = [
  '{n} tenía bingo y estaba viendo el celular.',
  '{n} estaba en otra dimensión.',
  'Bingo había… reflejos no.',
  'Al que se duerme se lo lleva la corriente, y el premio también.',
  '{n}: campeón del «ay, no me di cuenta».',
  'Tanto esperar para quedarse callado.',
  '{n} se quedó viendo el cartón como si fuera menú.',
  'Se le fue el bingo por andar en la luna.',
  'El cartón gritaba BINGO y {n} ni se inmutó.',
  '{n} pensó que el bingo se cantaba solo.',
]
export const FRASES_FALSO = [
  '{n} vio bingo donde no había.',
  'Ese cartón tiene más fe que números.',
  '{n} cantó antes de tiempo.',
  'Calma, {n}: todavía no es tu noche.',
  'El entusiasmo está, los números no.',
  '{n} jugó al bingo imaginario.',
]

export function fraseAlAzar(lista, nombre) {
  const r = new Uint32Array(1)
  crypto.getRandomValues(r)
  return lista[r[0] % lista.length].replaceAll('{n}', nombre)
}
