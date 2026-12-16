// Revisa que cada marca de «Adivina la marca» tenga su tipo (pista inicial) y que no haya tipos con marcas inventadas.
import { CATEGORIAS, TIPOS } from '../src/modules/organizar/juegos/marcas.js'
const marcas = new Set(CATEGORIAS.flatMap(c => c.marcas))
const conTipo = TIPOS.flatMap(t => t.marcas)
const sinTipo = [...marcas].filter(m => !conTipo.includes(m))
const sobran = conTipo.filter(m => !marcas.has(m))
const repetidas = conTipo.filter((m, i) => conTipo.indexOf(m) !== i)
console.log(`${marcas.size} marcas · ${TIPOS.length} tipos`)
for (const t of TIPOS) console.log(`${t.emoji} ${t.id}: ${t.marcas.length}`)
if (sinTipo.length || sobran.length || repetidas.length) {
  console.error({ sinTipo, sobran, repetidas })
  process.exit(1)
}
console.log('✓ todas las marcas tienen tipo')
