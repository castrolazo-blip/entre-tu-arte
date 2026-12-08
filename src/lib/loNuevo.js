// Obras "nuevas": las publicadas en los últimos días, de la más reciente a la más antigua.
// Si se subieron pocas, completa con las últimas para que la sección nunca quede vacía.
export const DIAS_NUEVO = 45
const DIA = 864e5

export function obrasNuevas(obras, minimo = 8) {
  const orden = [...obras].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
  const recientes = orden.filter(o => Date.now() - new Date(o.created_at) <= DIAS_NUEVO * DIA)
  return recientes.length >= minimo ? recientes : orden.slice(0, Math.max(minimo, recientes.length))
}
