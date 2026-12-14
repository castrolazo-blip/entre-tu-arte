import imgBingo from './img/bingo.webp'
import imgMarca from './img/marca.webp'
import imgImpostor from './img/impostor.webp'
import imgRapido from './img/rapido.webp'

// Los juegos disponibles, con su imagen y una explicación corta para los invitados.
export const CATALOGO = [
  {
    id: 'bingo', emoji: '🎱', titulo: 'Bingo', subtitulo: 'El que se duerme pierde', img: imgBingo,
    descripcion: 'El bingo de siempre, pero con nervios: cuando completés la figura, tocá ¡BINGO! a tiempo o perdés tu oportunidad.',
    pasos: ['Cada quien recibe su cartón en el teléfono.', 'Marcá los números que van saliendo.', 'Completá la figura y cantá rápido. Si cantás en falso, te castigan dos rondas.'],
  },
  {
    id: 'marca', emoji: '🏷️', titulo: 'Adivina la marca', subtitulo: 'Todos la ven menos vos', img: imgMarca,
    descripcion: 'Te toca una marca secreta que todos ven menos vos. Con preguntas de sí o no, adiviná cuál es antes que los demás.',
    pasos: ['En tu turno hacé preguntas de sí o no.', 'Para ver la marca de otro, tocá su nombre.', 'Después de unas rondas podés pedir una pista.'],
  },
  {
    id: 'impostor', emoji: '🕵️', titulo: 'El impostor', subtitulo: 'Uno disimula sin saber', img: imgImpostor,
    descripcion: 'Todos reciben la misma palabra menos uno: el impostor, que solo tiene una idea vaga. Hay que descubrirlo sin regalar la palabra.',
    pasos: ['Mirá tu palabra sin que nadie vea.', 'En tu turno escribí una pista y decila en voz alta.', 'Al final todos votan quién es el impostor.'],
  },
  {
    id: 'rapido', emoji: '⚡', titulo: 'El más rápido', subtitulo: 'Preguntas contra reloj', img: imgRapido,
    descripcion: 'Preguntas de cultura general, El Salvador, música, deportes y cine. Acertar suma, y acertar rápido suma más.',
    pasos: ['La pregunta aparece en todos los teléfonos a la vez.', 'Elegí una de las cuatro opciones antes de que se acabe el tiempo.', 'Gana quien junte más puntos al final.'],
  },
]

export const juegoDe = id => CATALOGO.find(j => j.id === id) || CATALOGO[0]
