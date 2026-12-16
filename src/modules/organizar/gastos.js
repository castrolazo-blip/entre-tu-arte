// Reparto de gastos. Todo en centavos para no perder ni un centavo al dividir.
export const aCentavos = x => Math.round(Number(x || 0) * 100)
export const dinero = c => `$${(Math.abs(c) / 100).toFixed(2)}`
// «−$5.00» (pone) · «+$10.00» (le devuelven) · «$0.00» (a mano)
export const conSigno = c => `${c > 0 ? '+' : c < 0 ? '−' : ''}${dinero(c)}`

// personas: [{ id, nombre, paga, pagado (en dólares) }]
// items (opcional): [{ id, nombre, gasto (dólares, total de esa cosa), exentos: [ids que no la pagan] }]
//   Cada cosa se divide entre los que entran en el reparto, menos los que no la pagan.
//   Sin items, todo el total se divide parejo (como antes).
// → { total, cuota, parejo, pagan, saldos: { id: centavos (+ le deben / − debe) }, debe: { id: centavos },
//     detalle: { id: [{ id, nombre, parte, exento }] }, excluidos: [{ nombre, personas }], transferencias, personas }
export function calcularReparto(personas, items = null) {
  const lista = personas.map(p => ({ ...p, c: aCentavos(p.pagado) }))
  const total = lista.reduce((s, p) => s + p.c, 0)
  const pagan = lista.filter(p => p.paga).sort((a, b) => a.nombre.localeCompare(b.nombre))
  const saldos = Object.fromEntries(lista.map(p => [p.id, p.c]))
  const debe = Object.fromEntries(lista.map(p => [p.id, 0]))
  const detalle = Object.fromEntries(lista.map(p => [p.id, []]))
  const excluidos = []
  const base0 = { total, cuota: 0, parejo: true, pagan: pagan.length, saldos, debe, detalle, excluidos, transferencias: [], personas: lista }
  if (!pagan.length || !total) return base0

  // Cada cosa con su monto; lo que no esté en ninguna cosa se divide parejo como «Otros gastos»
  const partes = (items || []).map(i => ({ id: i.id, nombre: i.nombre, c: aCentavos(i.gasto), ex: new Set(i.exentos || []) }))
  const resto = total - partes.reduce((s, i) => s + i.c, 0)
  if (resto > 0) partes.push({ id: 'otros', nombre: items ? 'Otros gastos' : 'Total', c: resto, ex: new Set() })
  for (const it of partes) {
    let entre = pagan.filter(p => !it.ex.has(p.id))
    if (!entre.length) entre = pagan                 // si sacaron a todos, lo pagan todos
    const fuera = pagan.filter(p => !entre.includes(p))
    if (fuera.length && it.c > 0) excluidos.push({ nombre: it.nombre, personas: fuera.map(p => p.nombre) })
    const base = Math.floor(it.c / entre.length)
    let sobra = it.c - base * entre.length           // los centavos que sobran los absorben los primeros
    for (const p of entre) {
      const v = base + (sobra > 0 ? 1 : 0); sobra--
      saldos[p.id] -= v; debe[p.id] += v
      detalle[p.id].push({ id: it.id, nombre: it.nombre, parte: v, exento: false })
    }
    for (const p of fuera) detalle[p.id].push({ id: it.id, nombre: it.nombre, parte: 0, exento: true })
  }
  const montos = pagan.map(p => debe[p.id])
  const parejo = Math.max(...montos) - Math.min(...montos) <= partes.length

  // Menos pagos posibles: el que más debe le paga al que más le deben
  const deben = lista.filter(p => saldos[p.id] < 0).map(p => ({ p, v: -saldos[p.id] })).sort((a, b) => b.v - a.v)
  const cobran = lista.filter(p => saldos[p.id] > 0).map(p => ({ p, v: saldos[p.id] })).sort((a, b) => b.v - a.v)
  const transferencias = []
  let i = 0, j = 0
  while (i < deben.length && j < cobran.length) {
    const monto = Math.min(deben[i].v, cobran[j].v)
    if (monto > 0) transferencias.push({ de: deben[i].p, a: cobran[j].p, monto })
    deben[i].v -= monto; cobran[j].v -= monto
    if (!deben[i].v) i++
    if (!cobran[j].v) j++
  }
  return { ...base0, cuota: Math.round(total / pagan.length), parejo, transferencias }
}

// Las cosas de un evento listas para calcularReparto.
// Panel: responsables = [ids] y gastos = { id: monto } · Invitado: responsables = [{ gasto }]
export const itemsCuenta = encargos => encargos.map(i => ({
  id: i.id, nombre: i.nombre, exentos: i.exentos || [],
  gasto: (i.responsables || []).reduce((s, r) => s + Number((typeof r === 'object' ? r.gasto : i.gastos?.[r]) || 0), 0),
}))
