import { periodo, diasTexto, horario, fechaLarga, aFecha, DIAS } from './fechas.js'
import { dinero, conSigno } from './gastos.js'

// Teléfono para wa.me: solo dígitos; 8 dígitos = El Salvador (503)
export function telWa(tel) {
  const n = String(tel || '').replace(/\D/g, '')
  if (!n) return ''
  return n.length === 8 ? `503${n}` : n
}

export const enlacePersonal = (token, eventoId) =>
  `${window.location.origin}${import.meta.env.BASE_URL}organizar/mi?c=${token}${eventoId ? `&e=${eventoId}` : ''}`

export const urlWhatsApp = (tel, texto) => `https://wa.me/${telWa(tel)}?text=${encodeURIComponent(texto)}`

const primerNombre = n => String(n || '').trim().split(/\s+/)[0] || ''
const firma = '\n\n_Si nos organizamos!_'
const limite = ev => (ev.fecha_limite ? `\n\n⏰ Por favor marcalo antes del *${fechaLarga(ev.fecha_limite, { mayus: false })}*.` : '')

export function msgInvitacion(nombre, ev, url) {
  return `Hola ${primerNombre(nombre)} 👋\n\nEstamos organizando *${ev.titulo}*.\n📅 ${periodo(ev.desde, ev.hasta)} · ${diasTexto(ev.dias)}\n🕖 ${horario(ev)}` +
    `\n\nEn tu enlace privado marcá solo los días que *NO podés*. Nadie más ve tu calendario:\n${url}` + limite(ev) + firma
}

export function msgRecordatorio(nombre, ev, url, faltanDias = 0) {
  if (faltanDias > 0) {
    return `Hola ${primerNombre(nombre)} 🙌 Para *${ev.titulo}* ya tenemos casi todo tu calendario de otros eventos: solo ${faltanDias === 1 ? 'falta 1 día' : `faltan ${faltanDias} días`} por confirmar.\n\nAbrí tu enlace, revisá y tocá «Listo»:\n${url}` + limite(ev) + firma
  }
  return `Hola ${primerNombre(nombre)} 🙌 Solo faltás vos para encontrar la fecha de *${ev.titulo}*.\n\nTe toma 1 minuto: marcá los días que no podés (o confirmá que podés todos):\n${url}` + limite(ev) + firma
}

// Días del evento que a la persona todavía le faltan por confirmar (0 si no aplica)
export const diasPendientes = inv => (!inv.respondio_en && inv.cubiertas > 0 && inv.posibles > inv.cubiertas ? inv.posibles - inv.cubiertas : 0)

export function msgVotacion(nombre, ev, url) {
  return `Hola ${primerNombre(nombre)} 🗳️ Ya tenemos las fechas en que más pueden para *${ev.titulo}*.\n\nVotá por tu favorita aquí:\n${url}` + firma
}

export function msgConfirmado(nombre, ev, url) {
  const d = aFecha(ev.fecha_elegida)
  return `Hola ${primerNombre(nombre)} 🎉 ¡Quedó confirmado!\n\n*${ev.titulo}*\n📅 ${fechaLarga(ev.fecha_elegida, { anio: d.getFullYear() !== new Date().getFullYear() })}\n🕖 ${horario(ev)}` +
    (ev.lugar ? `\n📍 ${ev.lugar}` : '') + `\n\n📌 *No perdás este enlace:* sirve para todas las actividades del evento: quién lleva qué, votaciones, fotos, juegos y más. Desde ahí también lo agregás a tu calendario:\n${url}` +
    `\n\n💡 Abrilo y tocá «Crear acceso directo» para tenerlo siempre a mano en tu celular.` + firma
}

// ── Recordatorio del evento (fecha ya confirmada) ────────────────────────────
// Cuánto falta: 0 hoy, 1 mañana, 2–6 «este sábado», más días «en N días». null si ya pasó.
export function cuandoEs(fecha, hoy) {
  const dias = Math.round((aFecha(fecha) - aFecha(hoy)) / 864e5)
  if (dias < 0) return null
  const dia = DIAS[aFecha(fecha).getDay()]
  return {
    dias,
    corto: dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : dias < 7 ? `este ${dia}` : `en ${dias} días`,
    titulo: dias === 0 ? '¡Es hoy! 🎉' : dias === 1 ? '¡Es mañana! 🙌' : dias < 7 ? `Es este ${dia} 🙌` : `Faltan ${dias} días ⏳`,
  }
}

// Encargos sin completar: «Bebidas» o «Bebidas (falta 1)» si ya tiene a alguien pero no todos los cupos
const pendientes = items => items.filter(i => !encargoCubierto(i))
  .map(i => (i.cupos != null && i.nombres.length ? `${i.nombre} (falta${i.cupos - i.nombres.length > 1 ? 'n' : ''} ${i.cupos - i.nombres.length})` : i.nombre))

// Recordatorio al grupo: qué lleva cada quien y qué falta. items = [{ nombre, cupos, nombres: [...] }]
export function textoRecordatorioGrupo(ev, hoy, items = []) {
  const c = cuandoEs(ev.fecha_elegida, hoy)
  const porPersona = new Map()
  for (const i of items) for (const n of i.nombres) porPersona.set(primerNombre(n), [...(porPersona.get(primerNombre(n)) || []), i.nombre])
  const falta = pendientes(items)
  const partes = [`⏰ *${ev.titulo}*${c ? ` · ${c.titulo}` : ''}`]
  if (porPersona.size) partes.push(`🧾 *Quién lleva qué*\n${[...porPersona].map(([n, cosas]) => `• ${n}: ${cosas.join(', ')}`).join('\n')}`)
  partes.push(falta.length ? `⏳ *Falta quién lleve:* ${falta.join(', ')}\nPara apuntarte, abrí tu enlace del evento y tocá «Yo lo llevo».` : '✅ Ya está todo cubierto.')
  return partes.join('\n\n') + firma
}

// Recordatorio personal: lo que lleva esa persona y lo que todavía falta
export function msgRecordatorioEvento(nombre, ev, url, hoy, { lleva = [], items = [] } = {}) {
  const c = cuandoEs(ev.fecha_elegida, hoy)
  const falta = pendientes(items)
  const partes = [`Hola ${primerNombre(nombre)} ⏰ *${ev.titulo}* es *${c ? c.corto : 'pronto'}*.`]
  partes.push(lleva.length ? `🧾 Vos llevás: *${lleva.join(', ')}*` : '🧾 Todavía no tenés nada apuntado.')
  partes.push(falta.length ? `⏳ Falta quién lleve: ${falta.join(', ')}\nSi podés con algo, apuntate aquí:\n${url}` : `✅ Lo demás ya está cubierto.\n${url}`)
  return partes.join('\n\n') + firma
}

export function msgEnlaceGeneral(nombre, url) {
  return `Hola ${primerNombre(nombre)} 👋 Este es tu enlace privado de *Si nos organizamos!*\n\nAhí vas a ver los eventos a los que te invitemos, marcar los días que no podés y votar por la fecha. No necesitás cuenta ni contraseña; guardalo y no lo compartás:\n${url}` + firma
}

// Mensajes según el momento del evento y si la persona ya respondió (el primero es el principal)
export function mensajesPara(inv, ev, url, extra = null) {
  if (ev.estado === 'confirmado') {
    const aviso = { texto: msgConfirmado(inv.nombre, ev, url), etiqueta: 'Avisar fecha' }
    if (!extra || !cuandoEs(ev.fecha_elegida, extra.hoy)) return [aviso]
    const rec = { texto: msgRecordatorioEvento(inv.nombre, ev, url, extra.hoy, extra.de(inv.persona_id)), etiqueta: 'Recordar' }
    return cuandoEs(ev.fecha_elegida, extra.hoy).dias <= 7 ? [rec, aviso] : [aviso, rec]
  }
  if (ev.estado === 'votacion') return [{ texto: msgVotacion(inv.nombre, ev, url), etiqueta: inv.voto ? 'Reenviar' : 'Pedir voto' }]
  if (ev.estado === 'disponibilidad' && !inv.respondio_en) return [
    { texto: msgInvitacion(inv.nombre, ev, url), etiqueta: 'Invitar' },
    { texto: msgRecordatorio(inv.nombre, ev, url, diasPendientes(inv)), etiqueta: 'Recordar' },
  ]
  return [{ texto: msgInvitacion(inv.nombre, ev, url), etiqueta: 'Reenviar' }]
}

// ── Status para compartir (en el grupo o para uno mismo) ─────────────────────
const lista = nombres => nombres.map(n => primerNombre(n)).join(', ')

export function textoStatus(ev, invitados) {
  const n = invitados.length
  if (ev.estado === 'votacion' || ev.estado === 'cerrada') {
    const si = invitados.filter(i => i.voto), no = invitados.filter(i => !i.voto)
    return `📊 *${ev.titulo}* · votación\n${si.length} de ${n} ya votaron` +
      (si.length ? `\n✅ Votaron: ${lista(si.map(i => i.nombre))}` : '') +
      (no.length ? `\n⏳ Faltan: ${lista(no.map(i => i.nombre))}` : '\n🎉 ¡Ya votaron todos!')
  }
  if (ev.estado === 'confirmado') return `📅 *${ev.titulo}* quedó confirmado: ${fechaLarga(ev.fecha_elegida, { mayus: false })}, ${horario(ev).toLowerCase()}.`
  const si = invitados.filter(i => i.respondio_en), no = invitados.filter(i => !i.respondio_en)
  return `📊 *${ev.titulo}*\n${si.length} de ${n} ya marcaron sus fechas` +
    (si.length ? `\n✅ Listos: ${lista(si.map(i => i.nombre))}` : '') +
    (no.length ? `\n⏳ Faltan: ${lista(no.map(i => i.nombre))}` : '\n🎉 ¡Ya respondieron todos!') +
    (ev.fecha_limite ? `\n⏰ Plazo: ${fechaLarga(ev.fecha_limite, { mayus: false })}` : '')
}

export function textoStatusGeneral(eventos) {
  const lineas = eventos.map(e => {
    if (e.estado === 'votacion' || e.estado === 'cerrada') {
      return `🗳️ *${e.titulo}*: ${e.votaron}/${e.invitados} votaron${e.sin_voto?.length ? ` · faltan ${lista(e.sin_voto)}` : ' ✅'}`
    }
    if (e.estado === 'confirmado') return `📅 *${e.titulo}*: confirmado para el ${fechaLarga(e.fecha_elegida, { mayus: false })}`
    return `📝 *${e.titulo}*: ${e.respondieron}/${e.invitados} respondieron${e.pendientes?.length ? ` · faltan ${lista(e.pendientes)}` : ' ✅'}`
  })
  return `📊 *Status de Si nos organizamos!*\n\n${lineas.join('\n')}`
}

// ── Amigo secreto ────────────────────────────────────────────────────────────
const detallesSorteo = s => [s.monto ? `💵 Monto: ${s.monto}` : '', s.fecha_intercambio ? `📅 Intercambio: ${fechaLarga(s.fecha_intercambio, { mayus: false })}` : '']
  .filter(Boolean).join('\n')

export function msgSorteoInvitacion(nombre, s, url) {
  const d = detallesSorteo(s)
  return `Hola ${primerNombre(nombre)} 🎁 En *${s.titulo.replace(/^Amigo secreto · /, '')}* vamos a hacer amigo secreto.${d ? `\n${d}` : ''}\n\nSi querés, en tu enlace privado podés escribir una lista de deseos (es opcional y la verá solo quien te regale). Cuando hagamos el sorteo te aviso:\n${url}` + firma
}

export function msgSorteoListo(nombre, s, url) {
  const d = detallesSorteo(s)
  return `Hola ${primerNombre(nombre)} 🎁 ¡Ya se hizo el sorteo de *${s.titulo}*!${d ? `\n${d}` : ''}\n\nAbrí tu enlace privado y tocá «Descubrir» para ver a quién te tocó. Nadie más lo ve, ni el organizador. 🤫\n${url}` + firma
}

// Lista de quién juega, para que el grupo confirme que están todos
export function textoListaSorteo(s, participantes, fuera = []) {
  const nombres = participantes.map(p => p.nombre).sort((a, b) => a.localeCompare(b))
  const datos = [s.monto && `💵 ${s.monto}`, s.fecha_intercambio && `📅 Intercambio: ${fechaLarga(s.fecha_intercambio, { mayus: false })}`].filter(Boolean)
  return `🎁 *${s.titulo}* · ¿quiénes juegan?\n` + (datos.length ? `${datos.join('\n')}\n` : '') +
    `\n${nombres.map((n, i) => `${i + 1}. ${n}`).join('\n')}\n\n*${nombres.length} participantes*` +
    (fuera.length ? `\n🚫 No juegan: ${fuera.map(i => i.nombre).join(", ")}` : '') +
    `\n\n¿Falta alguien o alguien no va a jugar? Avisame ${s.estado === 'sorteado' ? 'para ajustarlo.' : 'antes del sorteo.'}` + firma
}

export function textoStatusSorteo(s, participantes) {
  if (s.estado !== 'sorteado') return `🎁 *${s.titulo}*: ${participantes.length} participantes, el sorteo todavía no se ha hecho.`
  const si = participantes.filter(p => p.visto_en), no = participantes.filter(p => !p.visto_en)
  return `🎁 *${s.titulo}*\n${si.length} de ${participantes.length} ya vieron a quién les tocó` +
    (si.length ? `\n✅ Ya vieron: ${lista(si.map(p => p.nombre))}` : '') +
    (no.length ? `\n⏳ Faltan: ${lista(no.map(p => p.nombre))}` : '\n🎉 ¡Ya lo vieron todos!')
}

// ── Encargados ───────────────────────────────────────────────────────────────
export const SUGERIDOS = ['🍽️ Comida', '🎂 Pastel', '🥩 Carne', '🍚 Arroz', '🥗 Ensalada', '🥖 Pan', '🍿 Boquitas', '🍰 Postre',
  '🥤 Bebidas', '🧊 Hielo', '🍷 Vino', '🍺 Cerveza', '🥤 Vasos y platos', '🪑 Mesas', '🪑 Sillas', '🏠 Casa / lugar', '🧹 Limpieza', '🎵 Música']

// Cosas que suelen llevar varias personas: se agregan como «sin límite»
export const SUGERIDOS_VARIOS = ['🍿 Boquitas', '🍰 Postre', '🥤 Bebidas', '🍷 Vino', '🍺 Cerveza']

// cupos: 1 = una persona · N = hasta N · null = sin límite
export const encargoCubierto = i => (i.cupos == null ? i.nombres.length > 0 : i.nombres.length >= i.cupos)
export const textoCupos = c => (c == null ? 'varios, sin límite' : c === 1 ? '1 persona' : `hasta ${c} personas`)

// items: [{ nombre, detalle, cupos, nombres: ['Laura', …] }]
// Separado en dos bloques: primero lo que falta (para que alguien se apunte) y después lo ya cubierto
export function textoEncargos(ev, items) {
  const cubiertos = items.filter(encargoCubierto)
  const faltan = items.filter(i => !encargoCubierto(i))
  const det = i => (i.detalle ? ` (${i.detalle})` : '')
  const lineaFalta = i => {
    if (!i.nombres.length) return `• ${i.nombre}${det(i)}`
    const n = i.cupos - i.nombres.length
    return `• ${i.nombre}${det(i)}: ${lista(i.nombres)} + falta${n > 1 ? `n ${n}` : ' 1'}`
  }
  const lineaCubierto = i => `• ${i.nombre}${det(i)}: ${lista(i.nombres)}${i.cupos == null ? ' (pueden llevar más)' : ''}`
  const partes = [`🧾 *${ev.titulo}* · quién lleva qué\n${cubiertos.length} de ${items.length} cubiertos`]
  if (faltan.length) partes.push(`⏳ *Falta quién lleve (${faltan.length}):*\n${faltan.map(lineaFalta).join('\n')}`)
  if (cubiertos.length) partes.push(`✅ *Ya cubierto (${cubiertos.length}):*\n${cubiertos.map(lineaCubierto).join('\n')}`)
  partes.push(faltan.length ? 'Para apuntarte, abrí tu enlace del evento y tocá «Yo lo llevo».' : '🎉 ¡Ya está todo cubierto!')
  return partes.join('\n\n') + firma
}

// ── ¿Qué comemos? ────────────────────────────────────────────────────────────
export const MODOS = ['🍳 Cocinamos', '🛵 Pedimos', '👩‍🍳 Mandamos hacer']
export const esMandarHacer = t => /mandamos hacer/i.test(t || '')
export const MENU_SUGERIDO = ['🍕 Pizza', '🫓 Pupusas', '🥩 Carne asada', '🌮 Tacos', '🍗 Pollo', '🍔 Hamburguesas', '🍝 Pasta',
  '🍣 Sushi', '🥘 Paella', '🍖 Costillas', '🥪 Sándwiches', '🍜 Comida china']

const lineasConteo = q => q.opciones.map(o => `   ${o}: ${q.conteo?.[o] || 0}`).join('\n')
export function textoComida(ev, r) {
  const partes = [`🍽️ *${ev.titulo}* · ¿qué comemos?`]
  if (r.modo) {
    if (r.modo.estado === 'cerrada') partes.push(`Decidido: ${r.modo.resultado}${esMandarHacer(r.modo.resultado) && !r.menu ? ' (lo acordamos en el evento)' : ''}`)
    else partes.push(`¿Cocinamos, pedimos o mandamos hacer?\n${lineasConteo(r.modo)}${r.modo.faltan?.length ? `\n⏳ Faltan: ${lista(r.modo.faltan)}` : ''}`)
  }
  if (r.menu) {
    if (r.menu.estado === 'cerrada') partes.push(`${esMandarHacer(r.modo?.resultado) ? 'Mandamos a hacer' : 'Comemos'}: ${r.menu.resultado} 😋`)
    else partes.push(`¿Qué comemos?\n${lineasConteo(r.menu)}${r.menu.faltan?.length ? `\n⏳ Faltan: ${lista(r.menu.faltan)}` : ''}`)
  }
  if (Object.values(r).some(q => q.estado === 'abierta')) partes.push('Votá en tu enlace del evento.')
  return partes.join('\n\n') + firma
}

// ── Gastos ───────────────────────────────────────────────────────────────────
// r = calcularReparto(...) · detalle: [{ nombre, cosa, gasto }]
export function textoGastos(ev, r, detalle, conPagos = false) {
  const lineas = detalle.map(d => `• ${d.cosa}: ${primerNombre(d.nombre)} ${dinero(Math.round(d.gasto * 100))}`)
  const pagos = r.transferencias.map(t => `➡️ ${primerNombre(t.de.nombre)} le paga ${dinero(t.monto)} a ${primerNombre(t.a.nombre)}`)
  const totales = (r.personas || []).filter(p => p.paga || r.saldos[p.id]).map(p => [p, r.saldos[p.id] || 0])
    .sort((a, b) => a[1] - b[1]).map(([p, v]) => `• ${primerNombre(p.nombre)}: ${conSigno(v)}${v ? '' : ' ✅'}`)
  const fuera = (r.excluidos || []).map(x => `• ${x.nombre}: ${x.personas.map(primerNombre).join(', ')}`)
  return `💸 *${ev.titulo}* · gastos\nTotal: ${dinero(r.total)} · somos ${r.pagan} · ${r.parejo === false ? 'a cada quien le toca según lo que consume' : `toca ${dinero(r.cuota)} c/u`}\n\n${lineas.join('\n')}` +
    (fuera.length ? `\n\n*No pagan:*\n${fuera.join('\n')}` : '') +
    (totales.length ? `\n\n*Total por persona* (− pone · + le devuelven):\n${totales.join('\n')}` : '') +
    (conPagos && pagos.length ? `\n\n*Quién le paga a quién:*\n${pagos.join('\n')}` : '') + firma
}

// ── Invitación general para el grupo (sin enlaces personales) ────────────────
export function textoInvitacionGeneral(ev) {
  const lugar = ev.lugar ? `\n📍 ${ev.lugar}` : ''
  const detalle = ev.descripcion ? `\n\n${ev.descripcion}` : ''
  if (ev.estado === 'confirmado' && ev.fecha_elegida) {
    return `🎉 *${ev.titulo}*\n¡Quedó confirmado!\n\n📅 ${fechaLarga(ev.fecha_elegida)}\n🕖 ${horario(ev)}${lugar}${detalle}\n\n¡Los esperamos! 🙌` + firma
  }
  return `🎉 *${ev.titulo}*\n\nEstamos buscando la fecha en que todos podamos:\n📅 ${periodo(ev.desde, ev.hasta)} · ${diasTexto(ev.dias)}\n🕖 ${horario(ev)}${lugar}${detalle}` +
    `\n\nA cada quien le llega por privado su enlace para marcar los días que no puede.` +
    (ev.fecha_limite ? `\n⏰ Antes del ${fechaLarga(ev.fecha_limite, { mayus: false })}.` : '') + firma
}

// ── Rifas ────────────────────────────────────────────────────────────────────
export function textoRifa(ev, premio, ganador, n) {
  return `🎟️ *${ev.titulo}* · rifa\n\nPremio: *${premio}*\nEntre ${n} ${n === 1 ? 'persona' : 'personas'}…\n\n🏆 ¡Ganó *${primerNombre(ganador)}*! 🎉\n\nCada quien lo puede ver en su enlace del evento.` + firma
}
