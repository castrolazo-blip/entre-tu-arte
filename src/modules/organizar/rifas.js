// Rifas sin tablas nuevas: cada rifa se guarda como un encargo especial del evento.
//   nombre:  «🎟️ <premio>»   · cupos: 1   · responsable: el ganador
//   detalle: «rifa|<N>|+id8,id8…» (quiénes participan) o «rifa|<N>|-id8,…» (quiénes NO participan),
//            con los primeros 8 caracteres del id de cada persona; se guarda la lista más corta.
export const PREFIJO = '🎟️ '
export const esRifa = item => typeof item?.detalle === 'string' && item.detalle.startsWith('rifa|')
export const premioDe = item => String(item.nombre || '').replace(PREFIJO, '').trim()
const corto = id => String(id).replace(/-/g, '').slice(0, 8)

export function codificarRifa(participantes, todos) {
  const fuera = todos.filter(id => !participantes.includes(id))
  const [signo, lista] = fuera.length < participantes.length ? ['-', fuera] : ['+', participantes]
  const detalle = `rifa|${participantes.length}|${signo}${lista.map(corto).join(',')}`
  if (detalle.length > 200) throw new Error('rifa_grande')
  return detalle
}

export function leerRifa(item) {
  const [, n, cod = '+'] = String(item.detalle || '').split('|')
  const signo = cod[0]
  const ids = cod.slice(1).split(',').filter(Boolean)
  return {
    cantidad: Number(n) || 0,
    participa: personaId => (signo === '+' ? ids.includes(corto(personaId)) : !ids.includes(corto(personaId))),
  }
}

// Ganador al azar con el generador seguro del navegador
export function elegirAlAzar(lista) {
  const n = new Uint32Array(1)
  crypto.getRandomValues(n)
  return lista[n[0] % lista.length]
}
