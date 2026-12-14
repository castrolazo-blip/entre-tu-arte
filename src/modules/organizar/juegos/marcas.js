// Adivina la marca · datos y lógica pura
// Cada jugador tiene una marca que ven todos menos su dueño. En su turno pregunta cosas de sí o no.

export const CATEGORIAS = [
  { id: 'comida', nombre: 'Comida y bebida', marcas: ['Coca-Cola', 'Pepsi', "McDonald's", 'Burger King', 'KFC', 'Pizza Hut', "Domino's", 'Starbucks', 'Nestlé', 'Doritos', "Lay's", 'Oreo', 'Nutella', 'Red Bull', 'Gatorade', 'Heineken', 'Corona', "Kellogg's", 'Maggi', 'Kit Kat', "M&M's", 'Pringles', 'Subway', 'Taco Bell', "Wendy's", 'Little Caesars', 'Fanta', 'Sprite', "Jack Daniel's", 'Gerber'] },
  { id: 'tecnologia', nombre: 'Tecnología y apps', marcas: ['Apple', 'Samsung', 'Google', 'Microsoft', 'Facebook', 'Instagram', 'WhatsApp', 'TikTok', 'YouTube', 'Netflix', 'Spotify', 'Amazon', 'Uber', 'Airbnb', 'Tesla', 'Sony', 'PlayStation', 'Nintendo', 'Xbox', 'Huawei', 'Xiaomi', 'Intel', 'HP', 'Canon', 'Zoom', 'Waze', 'Disney+', 'Shein', 'Temu', 'Mercado Libre'] },
  { id: 'ropa', nombre: 'Ropa, moda y deporte', marcas: ['Nike', 'Adidas', 'Puma', 'Reebok', 'Under Armour', 'Converse', 'Vans', 'New Balance', 'Zara', 'H&M', "Levi's", 'Gucci', 'Louis Vuitton', 'Chanel', 'Ray-Ban', 'Rolex', 'Crocs', 'Tommy Hilfiger', 'Calvin Klein', 'Lacoste', "Victoria's Secret", 'The North Face', 'Skechers', 'Pandora', 'Guess', 'Forever 21', 'Swarovski', 'Ralph Lauren', 'Oakley', 'Casio'] },
  { id: 'autos', nombre: 'Autos y motores', marcas: ['Toyota', 'Honda', 'Nissan', 'Ford', 'Chevrolet', 'BMW', 'Mercedes-Benz', 'Audi', 'Ferrari', 'Lamborghini', 'Porsche', 'Volkswagen', 'Kia', 'Hyundai', 'Mazda', 'Jeep', 'Harley-Davidson', 'Yamaha', 'Suzuki', 'Mitsubishi', 'Volvo', 'Shell', 'Texaco', 'Michelin', 'Goodyear', 'Bridgestone', 'Tesla', 'Land Rover', 'Subaru', 'Ducati'] },
  { id: 'sv', nombre: 'De El Salvador y la región', marcas: ['Pollo Campero', 'Pilsener', 'Golden', 'Suprema', 'Kolashanpan', 'Salvacola', 'Diana', 'Super Selectos', 'Pan Lido', 'Simán', 'Pops', 'Biggest', 'Mister Donut', 'Tigo', 'Claro', 'Banco Agrícola', 'Sello de Oro', 'La Prensa Gráfica', 'El Diario de Hoy', 'Avianca', 'PriceSmart', 'Walmart'] },
]
export const TODAS = { id: 'todas', nombre: 'Todas mezcladas' }
export const categoria = id => CATEGORIAS.find(c => c.id === id) || TODAS

// Preguntas de la pista: la app sortea una y quién la contesta
export const PREGUNTAS_PISTA = [
  '¿De qué color es su logo?',
  '¿Qué vende o a qué se dedica?',
  '¿De qué país es?',
  'Decí una palabra que la describa (sin decir el nombre).',
  '¿Dónde la comprás o la usás?',
  'Imitá su comercial o su sonido (sin decir el nombre).',
  '¿Con qué letra empieza?',
  '¿Cuántas sílabas tiene su nombre?',
  '¿Es cara o barata?',
  'Nombrá a su competencia.',
  '¿Quién la usaría? Describí a su cliente típico.',
  '¿Cuál es su producto más famoso?',
]

export const FRASES_ULTIMO = [
  'Lo importante es participar… ¿verdad?',
  'Ni con pistas, pero con mucho estilo.',
  'La marca estaba en su frente y en ningún otro lado de su mente.',
  'Mañana seguro le cae el veinte.',
  'Campeón de la paciencia.',
]

const azar = n => { const r = new Uint32Array(1); crypto.getRandomValues(r); return r[0] % n }
export const alAzar = lista => lista[azar(lista.length)]
export function barajar(lista) {
  const l = [...lista]
  for (let i = l.length - 1; i > 0; i--) { const j = azar(i + 1); [l[i], l[j]] = [l[j], l[i]] }
  return l
}

// Una marca distinta por jugador (si faltan en la categoría, completa con las demás)
export function repartir(ids, categoriaId, usadas = []) {
  const todas = CATEGORIAS.flatMap(c => c.marcas)
  const base = categoriaId === 'todas' ? todas : categoria(categoriaId).marcas
  const libres = barajar([...new Set(base)].filter(m => !usadas.includes(m)))
  const extra = barajar([...new Set(todas)].filter(m => !usadas.includes(m) && !libres.includes(m)))
  const pila = [...libres, ...extra]
  return Object.fromEntries(ids.map((id, i) => [id, pila[i] || `Marca ${i + 1}`]))
}

// Las marcas viajan disfrazadas: no aparecen a simple vista en la red
export const ocultar = s => btoa(unescape(encodeURIComponent([...s].reverse().join(''))))
export const revelar = s => { try { return [...decodeURIComponent(escape(atob(s)))].reverse().join('') } catch { return '' } }

export const semillaMarca = () => { const r = new Uint32Array(2); crypto.getRandomValues(r); return `m${r[0].toString(36)}${r[1].toString(36)}` }
