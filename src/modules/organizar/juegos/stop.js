import { normal, azar } from './bots.js'

// «Bachillerato Stop»: sale una letra y cada quien escribe una palabra por categoría.
// Palabra única 10 · repetida 5 · vacía, «paso» o que no empieza con la letra 0. El administrador corrige.

export const CATEGORIAS_STOP = [
  { id: 'nombre', nombre: 'Nombre' },
  { id: 'apellido', nombre: 'Apellido' },
  { id: 'cosa', nombre: 'Cosa' },
  { id: 'lugar', nombre: 'País o ciudad' },
  { id: 'fruta', nombre: 'Fruta o verdura' },
  { id: 'animal', nombre: 'Animal' },
  { id: 'comida', nombre: 'Comida' },
  { id: 'color', nombre: 'Color' },
  { id: 'marca', nombre: 'Marca' },
  { id: 'profesion', nombre: 'Profesión u oficio' },
  { id: 'famoso', nombre: 'Famoso' },
  { id: 'pelicula', nombre: 'Película o serie' },
  { id: 'cuerpo', nombre: 'Parte del cuerpo' },
  { id: 'deporte', nombre: 'Deporte' },
]
export const CATEGORIAS_BASE = ['nombre', 'apellido', 'cosa', 'lugar', 'fruta', 'animal', 'comida', 'color']
export const nombreCategoria = id => CATEGORIAS_STOP.find(c => c.id === id)?.nombre || id

export const LETRAS_FACILES = 'ABCDEFGHIJLMNOPRSTUV'.split('')
export const LETRAS_TODAS = 'ABCDEFGHIJKLMNÑOPQRSTUVWXYZ'.split('')

export const PUNTOS = { unica: 10, repetida: 5, nada: 0 }

// Primera letra comparable (sin tilde): «Ávila» empieza con A
const inicial = s => { const c = (s || '').trim().normalize('NFC').charAt(0).toUpperCase(); return c === 'Ñ' ? c : c.normalize('NFD').charAt(0) }
export const empiezaCon = (palabra, letra) => !!palabra && inicial(palabra) === letra

// Puntos sugeridos de una categoría: { id: { pts, repetida, invalida } }
export function sugerir(palabras, letra) {
  const validas = Object.entries(palabras).filter(([, p]) => empiezaCon(p, letra))
  const veces = {}
  for (const [, p] of validas) veces[normal(p)] = (veces[normal(p)] || 0) + 1
  const r = {}
  for (const [id, p] of Object.entries(palabras)) {
    if (!p?.trim()) r[id] = { pts: 0, vacia: true }
    else if (!empiezaCon(p, letra)) r[id] = { pts: 0, invalida: true }
    else if (veces[normal(p)] > 1) r[id] = { pts: PUNTOS.repetida, repetida: true }
    else r[id] = { pts: PUNTOS.unica }
  }
  return r
}

// Diccionario chico para los jugadores de prueba (bots)
const DICC = {
  nombre: 'Ana Andrés Beatriz Bruno Carla Carlos Daniela Diego Elena Ernesto Fátima Fernando Gabriela Gustavo Hilda Héctor Irene Iván Julia Jorge Karla Laura Luis María Mario Natalia Nelson Olga Óscar Patricia Pedro Rosa Ricardo Sofía Samuel Teresa Tomás Úrsula Ulises Valeria Víctor',
  apellido: 'Álvarez Aguilar Benítez Bonilla Castro Cruz Díaz Durán Escobar Estrada Flores Fuentes García Guzmán Hernández Herrera Ibáñez Iglesias Jiménez Juárez López Linares Martínez Molina Navarro Núñez Ortiz Orellana Pérez Portillo Ramírez Rivas Sánchez Solís Torres Trejo Ulloa Urrutia Vásquez Velásquez',
  cosa: 'Anillo Almohada Botella Borrador Cuchara Cama Dado Disco Escoba Espejo Foco Florero Guitarra Gorra Hamaca Hilo Imán Iglú Jarra Juguete Lápiz Llave Mesa Mochila Navaja Nevera Olla Peine Plato Reloj Regla Silla Sombrero Tijera Taza Uña Urna Vaso Vela',
  lugar: 'Argentina Alemania Brasil Bogotá Chile Cuba Dinamarca Durango Ecuador España Francia Florencia Guatemala Grecia Honduras Holanda Italia India Japón Jamaica Londres Lima México Madrid Nicaragua Noruega Oaxaca Oslo Panamá Perú Roma Rusia Suecia Santa Ana Tokio Turquía Uruguay Usulután Venezuela Viena',
  fruta: 'Aguacate Ajo Banano Berenjena Cereza Coco Durazno Dátil Elote Espinaca Fresa Frambuesa Guayaba Granada Higo Haba Icaco Jocote Jícama Lima Limón Mango Melón Naranja Nance Oliva Papaya Pera Rábano Repollo Sandía Sapote Tomate Toronja Uva Uchuva Vainilla',
  animal: 'Águila Ardilla Ballena Burro Caballo Conejo Delfín Danta Elefante Erizo Foca Flamenco Gato Gallina Hormiga Hipopótamo Iguana Impala Jaguar Jirafa León Lobo Mono Mapache Nutria Oso Oveja Perro Pato Rana Ratón Sapo Serpiente Tigre Tortuga Urraca Venado Vaca',
  comida: 'Arroz Atol Burrito Buñuelo Ceviche Chorizo Dona Dulce Empanada Enchilada Frijoles Flan Gallo en chicha Guacamole Hamburguesa Huevo Jamón Jalea Lasaña Lentejas Macarrones Mole Nachos Natilla Omelette Ojuelas Pupusa Pizza Quesadilla Ravioles Riguas Sopa Sushi Tamal Tacos Torreja Uvas Vigorón',
  color: 'Amarillo Azul Blanco Beige Café Celeste Dorado Escarlata Esmeralda Fucsia Gris Granate Hueso Índigo Jade Lila Lavanda Marrón Morado Negro Naranja Ocre Oro Plateado Púrpura Rojo Rosado Salmón Turquesa Terracota Uva Verde Violeta Vino',
}
const POR_LETRA = {}
for (const [cat, txt] of Object.entries(DICC)) {
  const palabras = txt.match(/[A-ZÁÉÍÓÚÑ][a-záéíóúñü]+(?: en [a-z]+| Ana)?/g) || []
  for (const p of palabras) ((POR_LETRA[cat] ||= {})[inicial(p)] ||= []).push(p)
}
// Palabra de un bot: a veces no sabe (null). Puede repetir la de otro bot a propósito.
export function palabraDeBot(cat, letra) {
  const lista = POR_LETRA[cat]?.[letra]
  if (!lista?.length || azar() < 0.2) return null
  return lista[Math.floor(azar() * lista.length)]
}
