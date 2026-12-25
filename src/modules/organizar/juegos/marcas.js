// Adivina la marca · datos y lógica pura
// Cada jugador tiene una marca que ven todos menos su dueño. En su turno pregunta cosas de sí o no.

export const CATEGORIAS = [
  { id: 'comida', nombre: 'Comida y bebida', marcas: ['Coca-Cola', 'Pepsi', "McDonald's", 'Burger King', 'KFC', 'Pizza Hut', "Domino's", 'Starbucks', 'Nestlé', 'Doritos', "Lay's", 'Oreo', 'Nutella', 'Red Bull', 'Gatorade', 'Heineken', 'Corona', "Kellogg's", 'Maggi', 'Kit Kat', "M&M's", 'Pringles', 'Subway', 'Taco Bell', "Wendy's", 'Little Caesars', 'Fanta', 'Sprite', "Jack Daniel's", 'Gerber'] },
  { id: 'tecnologia', nombre: 'Tecnología y apps', marcas: ['Apple', 'Samsung', 'Google', 'Microsoft', 'Facebook', 'Instagram', 'WhatsApp', 'TikTok', 'YouTube', 'Netflix', 'Spotify', 'Amazon', 'Uber', 'Airbnb', 'Tesla', 'Sony', 'PlayStation', 'Nintendo', 'Xbox', 'Huawei', 'Xiaomi', 'Intel', 'HP', 'Canon', 'Zoom', 'Waze', 'Disney+', 'Shein', 'Temu', 'Mercado Libre'] },
  { id: 'ropa', nombre: 'Ropa, moda y deporte', marcas: ['Nike', 'Adidas', 'Puma', 'Reebok', 'Under Armour', 'Converse', 'Vans', 'New Balance', 'Zara', 'H&M', "Levi's", 'Gucci', 'Louis Vuitton', 'Chanel', 'Ray-Ban', 'Rolex', 'Crocs', 'Tommy Hilfiger', 'Calvin Klein', 'Lacoste', "Victoria's Secret", 'The North Face', 'Skechers', 'Pandora', 'Guess', 'Forever 21', 'Swarovski', 'Ralph Lauren', 'Oakley', 'Casio'] },
  { id: 'autos', nombre: 'Autos y motores', marcas: ['Toyota', 'Honda', 'Nissan', 'Ford', 'Chevrolet', 'BMW', 'Mercedes-Benz', 'Audi', 'Ferrari', 'Lamborghini', 'Porsche', 'Volkswagen', 'Kia', 'Hyundai', 'Mazda', 'Jeep', 'Harley-Davidson', 'Yamaha', 'Suzuki', 'Mitsubishi', 'Volvo', 'Shell', 'Texaco', 'Michelin', 'Goodyear', 'Bridgestone', 'Tesla', 'Land Rover', 'Subaru', 'Ducati'] },
  { id: 'sv', nombre: 'De El Salvador y la región', marcas: ['Pollo Campero', 'Pilsener', 'Golden', 'Suprema', 'Kolashanpan', 'Salvacola', 'Diana', 'Super Selectos', 'Pan Lido', 'Simán', 'Pops', 'Biggest', 'Mister Donut', 'Tigo', 'Claro', 'Banco Agrícola', 'Sello de Oro', 'La Prensa Gráfica', 'El Diario de Hoy', 'Avianca', 'PriceSmart', 'Walmart', 'Tropical', 'Cristal', 'Agua Alpina', 'Regia', 'Lactolac', 'Petacones', 'Arroz San Pedro', 'Pollo Indio', 'Sorbetes Sarita', 'Café Listo', 'Típicos Margoth', 'La Pampa', 'Los Cebollines', 'Pan Sinaí', 'La Neveria', 'Despensa de Don Juan', 'La Despensa Familiar', 'Maxi Despensa', 'La Curacao', 'Prado', 'Vidrí', 'Freund', 'Farmacias San Nicolás', 'Farmacias Económicas', 'Metrocentro', 'Multiplaza', 'La Gran Vía', 'Hugo', 'Chivo Wallet', 'TACA', 'Banco Cuscatlán', 'Davivienda', 'Banco Hipotecario', 'ANDA', 'CAESS', 'Diario El Mundo', 'TCS'] },
]
export const TODAS = { id: 'todas', nombre: 'Todas mezcladas' }

// Guía para preguntar: la lista de tipos sale en el turno (sin decir cuál es) y el jugador pregunta
// «¿soy una bebida?», «¿soy transporte?»… Toda marca de arriba tiene que caber en uno de estos tipos
// (lo revisa scripts/revisar-marcas.mjs antes de publicar).
export const TIPOS = [
  { id: 'bebida', corto: 'Bebida', emoji: '🥤', texto: 'Es una bebida', marcas: ['Coca-Cola', 'Pepsi', 'Red Bull', 'Gatorade', 'Heineken', 'Corona', 'Fanta', 'Sprite', "Jack Daniel's", 'Pilsener', 'Golden', 'Suprema', 'Kolashanpan', 'Salvacola', 'Tropical', 'Cristal', 'Agua Alpina', 'Regia'] },
  { id: 'comida', corto: 'Comida', emoji: '🍫', texto: 'Es comida (algo que se compra para comer)', marcas: ['Nestlé', 'Doritos', "Lay's", 'Oreo', 'Nutella', "Kellogg's", 'Maggi', 'Kit Kat', "M&M's", 'Pringles', 'Gerber', 'Diana', 'Pan Lido', 'Sello de Oro', 'Lactolac', 'Petacones', 'Arroz San Pedro', 'Pollo Indio', 'Sorbetes Sarita', 'Café Listo'] },
  { id: 'restaurante', corto: 'Restaurante o café', emoji: '🍔', texto: 'Es un lugar: restaurante o café', marcas: ["McDonald's", 'Burger King', 'KFC', 'Pizza Hut', "Domino's", 'Starbucks', 'Subway', 'Taco Bell', "Wendy's", 'Little Caesars', 'Pollo Campero', 'Pops', 'Biggest', 'Mister Donut', 'Típicos Margoth', 'La Pampa', 'Los Cebollines', 'Pan Sinaí', 'La Neveria'] },
  { id: 'tienda', corto: 'Tienda o súper', emoji: '🛒', texto: 'Es un lugar: tienda, supermercado, farmacia o centro comercial', marcas: ['Super Selectos', 'Simán', 'PriceSmart', 'Walmart', 'Despensa de Don Juan', 'La Despensa Familiar', 'Maxi Despensa', 'La Curacao', 'Prado', 'Vidrí', 'Freund', 'Farmacias San Nicolás', 'Farmacias Económicas', 'Metrocentro', 'Multiplaza', 'La Gran Vía'] },
  { id: 'transporte', corto: 'Transporte', emoji: '🚗', texto: 'Es transporte (carros, motos o aviones)', marcas: ['Toyota', 'Honda', 'Nissan', 'Ford', 'Chevrolet', 'BMW', 'Mercedes-Benz', 'Audi', 'Ferrari', 'Lamborghini', 'Porsche', 'Volkswagen', 'Kia', 'Hyundai', 'Mazda', 'Jeep', 'Harley-Davidson', 'Yamaha', 'Suzuki', 'Mitsubishi', 'Volvo', 'Tesla', 'Land Rover', 'Subaru', 'Ducati', 'Avianca', 'TACA'] },
  { id: 'carro', corto: 'Para el carro', emoji: '⛽', texto: 'Es algo para el carro (gasolina o llantas)', marcas: ['Shell', 'Texaco', 'Michelin', 'Goodyear', 'Bridgestone'] },
  { id: 'tecnologia', corto: 'Tecnología', emoji: '💻', texto: 'Es tecnología (aparatos o computadoras)', marcas: ['Apple', 'Samsung', 'Google', 'Microsoft', 'Sony', 'PlayStation', 'Nintendo', 'Xbox', 'Huawei', 'Xiaomi', 'Intel', 'HP', 'Canon'] },
  { id: 'app', corto: 'App o internet', emoji: '📱', texto: 'Es una app o página de internet', marcas: ['Facebook', 'Instagram', 'WhatsApp', 'TikTok', 'YouTube', 'Netflix', 'Spotify', 'Amazon', 'Uber', 'Airbnb', 'Zoom', 'Waze', 'Disney+', 'Shein', 'Temu', 'Mercado Libre', 'Hugo', 'Chivo Wallet'] },
  { id: 'ropa', corto: 'Moda', emoji: '👕', texto: 'Es moda: ropa, zapatos o perfume', marcas: ['Nike', 'Adidas', 'Puma', 'Reebok', 'Under Armour', 'Converse', 'Vans', 'New Balance', 'Zara', 'H&M', "Levi's", 'Gucci', 'Louis Vuitton', 'Chanel', 'Crocs', 'Tommy Hilfiger', 'Calvin Klein', 'Lacoste', "Victoria's Secret", 'The North Face', 'Skechers', 'Guess', 'Forever 21', 'Ralph Lauren'] },
  { id: 'accesorio', corto: 'Accesorio', emoji: '⌚', texto: 'Es un accesorio (relojes, lentes o joyas)', marcas: ['Ray-Ban', 'Rolex', 'Pandora', 'Swarovski', 'Oakley', 'Casio'] },
  { id: 'servicio', corto: 'Servicio', emoji: '📶', texto: 'Es un servicio (teléfono, banco, luz o agua)', marcas: ['Tigo', 'Claro', 'Banco Agrícola', 'Banco Cuscatlán', 'Davivienda', 'Banco Hipotecario', 'ANDA', 'CAESS'] },
  { id: 'periodico', corto: 'Periódico o TV', emoji: '📰', texto: 'Es un periódico o un canal de TV', marcas: ['La Prensa Gráfica', 'El Diario de Hoy', 'Diario El Mundo', 'TCS'] },
]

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

// Una marca distinta por jugador. No se usan las de la partida en curso (enJuego) ni las de las
// últimas partidas (recientes); si faltan en la categoría, completa con las demás categorías, y solo
// si ya no queda ninguna repite las recientes, empezando por las más viejas.
export function repartir(ids, categoriaId, enJuego = [], recientes = []) {
  const todas = [...new Set(CATEGORIAS.flatMap(c => c.marcas))]
  const base = categoriaId === 'todas' ? todas : [...new Set(categoria(categoriaId).marcas)]
  const fuera = new Set([...enJuego, ...recientes])
  const libres = barajar(base.filter(m => !fuera.has(m)))
  const extra = barajar(todas.filter(m => !fuera.has(m) && !base.includes(m)))
  const viejas = [...new Set(recientes)].reverse().filter(m => !enJuego.includes(m))   // la más vieja primero
  const pila = [...libres, ...extra, ...viejas]
  return Object.fromEntries(ids.map((id, i) => [id, pila[i] || `Marca ${i + 1}`]))
}

// Memoria de las últimas partidas (en este teléfono/compu, para todos los eventos): sus marcas no se repiten
export const PARTIDAS_SIN_REPETIR = 10
const CLAVE_HISTORIAL = 'sno-marca-historial'
export function leerHistorial() {
  try { const h = JSON.parse(localStorage.getItem(CLAVE_HISTORIAL)); return Array.isArray(h) ? h.filter(Array.isArray) : [] } catch { return [] }
}
// recientes: marcas de las últimas partidas, la más nueva primero
export const marcasRecientes = () => leerHistorial().flat()
// Anota las marcas de una partida (partida nueva) o suma las de quien entró tarde (misma partida)
export function anotarPartida(marcas, nueva = true) {
  try {
    const h = leerHistorial()
    if (nueva || !h.length) h.unshift([...marcas]); else h[0] = [...new Set([...h[0], ...marcas])]
    localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(h.slice(0, PARTIDAS_SIN_REPETIR)))
  } catch { /* sin memoria */ }
}

// Las marcas viajan disfrazadas: no aparecen a simple vista en la red
export const ocultar = s => btoa(unescape(encodeURIComponent([...s].reverse().join(''))))
export const revelar = s => { try { return [...decodeURIComponent(escape(atob(s)))].reverse().join('') } catch { return '' } }

export const semillaMarca = () => { const r = new Uint32Array(2); crypto.getRandomValues(r); return `m${r[0].toString(36)}${r[1].toString(36)}` }
