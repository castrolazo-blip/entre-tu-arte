import imgBingo from './img/bingo.webp'
import imgMarca from './img/marca.webp'
import imgImpostor from './img/impostor.webp'
import imgRapido from './img/rapido.webp'
import imgStop from './img/stop.webp'
import imgPapa from './img/papa.webp'
import imgMimica from './img/mimica.webp'
import imgTrivia from './img/trivia.webp'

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
  {
    id: 'trivia', emoji: '🧠', titulo: 'Trivia de menos a más', subtitulo: 'De fáciles a difíciles', img: imgTrivia,
    descripcion: 'Preguntas de ciencias, matemáticas, arte, películas, deportes, música, geografía, El Salvador y adivinanzas. Empiezan fáciles y terminan difíciles (pero no complicadas). Gana quien acierta más.',
    pasos: ['La pregunta aparece en todos los teléfonos a la vez.', 'Elegí una de las cuatro opciones antes de que se acabe el tiempo.', 'Cada nivel es más difícil. Gana quien junte más aciertos; si empatan, el más rápido.'],
  },
  {
    id: 'stop', emoji: '✍️', titulo: 'Bachillerato Stop', subtitulo: 'Una letra, muchas categorías', img: imgStop,
    descripcion: 'Sale una letra al azar y tenés que escribir una palabra en cada categoría: nombre, apellido, cosa, país, fruta, animal y más. Si nadie más escribió tu palabra vale 10; si se repite, 5.',
    pasos: ['Aparece la letra y la primera categoría: escribí y tocá «Siguiente», o «Paso» si no sabés.', 'Si llenás todo antes del tiempo, tocá «¡Bachillerato Stop!»: los demás tienen 5 segundos.', 'Al final se revisa categoría por categoría y se suman los puntos.'],
  },
  {
    id: 'papa', emoji: '🥔', titulo: 'Papa caliente', subtitulo: 'Que no te explote a vos', img: imgPapa,
    descripcion: 'Se pasan una pelota de verdad (o la papa salta de celular en celular). Para pasarla tenés que decir algo de la categoría, rápido: tiene una mecha secreta y al que le explota pierde una vida (y quizá le toca un reto).',
    pasos: ['Si te llega la pelota (o la papa en tu celular), decí en voz alta algo de la categoría: una fruta, un país…', 'Pasala rápido. En la versión con celulares tocás a quién se la pasás.', 'Al que le explota pierde una vida. El último que queda en pie gana.'],
  },
  {
    id: 'mimica', emoji: '🎭', titulo: 'Mimos y muecas', subtitulo: 'Actuá sin hablar', img: imgMimica,
    descripcion: 'Dos equipos se turnan para actuar palabras sin hablar. Cada palabra dura 10 segundos: fáciles valen 1 punto y difíciles 2. Un juez revisa que todo sea limpio.',
    pasos: ['Se arman dos equipos (al azar o elegidos) y un juez.', 'En tu turno ves 4 palabras, una por una: actuala y tocá «¡La adivinaron!» cuando acierten.', 'Ronda 1 fáciles, ronda 2 mezcladas, ronda 3 difíciles. Gana el equipo con más puntos.'],
  },
]

export const juegoDe = id => CATALOGO.find(j => j.id === id) || CATALOGO[0]
