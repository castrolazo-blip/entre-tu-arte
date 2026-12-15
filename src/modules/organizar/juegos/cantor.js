// Cantor animador del bingo: comenta lo que pasa en la partida con picardía salvadoreña.
// {n} = nombre del jugador · {m} = nombre del rival. Tres personalidades que elige el anfitrión.

export const PERSONALIDADES = [
  { id: 'no', nombre: 'Callado', emoji: '🤐', texto: 'Solo canta los números.' },
  { id: 'educadito', nombre: 'Educadito', emoji: '😇', texto: 'Amable, familiar y divertido.' },
  { id: 'bocon', nombre: 'Bocón', emoji: '😏', texto: 'Burlón, sarcástico y competitivo.' },
  { id: 'sinfiltro', nombre: 'Sin filtro', emoji: '😈', texto: 'Malicioso e irreverente, con doble sentido. Para amigos de confianza.' },
]

const F = {
  educadito: {
    cerca1: [
      '{n}, ¡te falta uno solito! Que la suerte te acompañe.',
      '¡Uy, {n} está a un número! Todos atentos.',
      '{n}, preparate que ya casi cantás bingo.',
      'A {n} le falta nada más uno. ¡Qué emoción!',
      '{n}, respirá hondo: estás a una bolita.',
      '¡Suspenso! {n} está esperando un solo número.',
    ],
    cerca2: [
      '{n}, vas muy bien, ya te faltan dos.',
      '¡Ánimo, {n}! Dos números y es tuyo.',
      '{n} se está acercando sin hacer ruido: le faltan dos.',
      '{n}, ya casi, no te desesperés.',
      'Ojo con {n}, que ya está a dos de ganar.',
    ],
    sequia: [
      '{n}, calma, que tu número ya viene.',
      '{n}, la suerte está tomando café, ya regresa.',
      'Paciencia, {n}: los buenos números se hacen esperar.',
      '{n}, no te preocupés, esto apenas empieza.',
      '{n}, te mando buena vibra para la próxima bolita.',
    ],
    distraido: [
      '{n}, tenés números sin marcar. ¡Revisá tu cartón!',
      '{n}, ojito con el cartón que se te pasó uno.',
      '{n}, despertá que ya salieron números tuyos.',
      '{n}, ¿ya marcaste todo? Echale un ojo.',
      'Un recordatorio cariñoso para {n}: revisá tu cartón.',
    ],
    ultimo: [
      '{n}, vas de último, pero el último puede ser el primero.',
      '{n}, todavía hay chance, ¡no te rindás!',
      '{n}, la remontada empieza ya.',
      'Un aplauso para {n}, que sigue con toda la fe.',
    ],
    rivalidad: [
      '{n} y {m} van parejos. ¡Esto se pone bueno!',
      '¡Empate entre {n} y {m}! ¿Quién gana?',
      '{n}, cuidado que {m} va igualito que vos.',
      '{n} y {m}, que gane el mejor.',
    ],
    racha: [
      '{n} va en racha: ¡tres seguidos!',
      '¡Qué suerte la de {n}! No para de marcar.',
      '{n}, hoy es tu noche, se nota.',
      '{n} está imparable, ¡felicidades!',
    ],
    general: [
      '¡Vamos, que esto se pone emocionante!',
      'Todos atentos a sus cartones.',
      '¡Qué bonito ver a todos jugando juntos!',
      'Recuerden: el que se duerme pierde.',
      'Ya falta poco para que alguien grite bingo.',
      'Sigan así, que la suerte está repartida.',
    ],
    falso: [
      '{n}, casi casi, pero todavía no.',
      'Calma, {n}: el entusiasmo está bonito, pero faltan números.',
      '{n} se emocionó un poquito antes de tiempo.',
      'Buen intento, {n}. ¡La próxima es la buena!',
    ],
    dormido: [
      '¡Ay, {n}! Tenías bingo y no lo cantaste a tiempo.',
      '{n} se distrajo y se le fue el bingo.',
      '{n}, la próxima cantá más rápido, ¡te lo merecías!',
      'Se le pasó a {n}. ¡El que se duerme pierde!',
    ],
  },
  bocon: {
    cerca1: [
      '{n}, ya te falta poquito, no la vayás a regar.',
      '{n}, andá preparando la garganta porque ya casi gritás bingo.',
      '{n}, ya casi, pero del plato a la boca se cae la sopa.',
      '{n}, respirá profundo, que ya te vi la cara de nervios.',
      '{n}, todavía no celebrés que aquí todo puede pasar.',
      '{n}, ya casi podés ir escogiendo tu premio.',
      '{n}, no parpadeés que se te puede ir la oportunidad.',
      'A {n} le falta uno y ya está sudando frío.',
    ],
    cerca2: [
      '{n}, hasta que por fin se te está haciendo una.',
      '{n}, si perdés esta, ya es por gusto.',
      '{n}, dejá el chisme que estás a dos de ganar.',
      '{n} viene sin hacer ruido, a dos números. Sospechoso.',
      '{n}, a dos de ganar y con cara de que no sabe.',
    ],
    sequia: [
      '{n}, a la velocidad que vas, terminamos mañana.',
      '{n}, ¿de verdad estás jugando el mismo bingo que nosotros?',
      '{n}, ¿querés que te cambie el cartón o la suerte?',
      '{n}, a vos no te sale ni el saludo.',
      '{n}, ese cartón necesita oración.',
      '{n}, qué barbaridad, ni por equivocación te sale una.',
      '{n}, lo tuyo ya es mala suerte profesional.',
      '{n}, creo que tus números vienen en el próximo bingo.',
    ],
    distraido: [
      '{n}, soltá el teléfono… bueno, no, que ahí estás jugando.',
      '{n}, menos boquita y más cartón.',
      '{n}, ¿te repetimos todas desde el principio?',
      '{n}, el chisme puede esperar, las bolitas no.',
      '{n}, concentrate, que esto no es reunión de negocios.',
      '{n}, tenés números sin marcar, despertate.',
      '{n}, ¿estás esperando que yo te los marque también?',
      '{n}, regresá con nosotros, te extrañamos.',
      '{n}, después no digás que no te avisé.',
    ],
    ultimo: [
      '{n}, ¿veniste a jugar o solo a acompañarnos?',
      '{n}, si seguimos así, te vamos a dar un premio por perseverancia.',
      '{n}, ya te pasó medio mundo y vos como si nada.',
      '{n}, vas de último pero con mucha dignidad.',
      '{n}, tu cartón está de adorno, ¿verdad?',
    ],
    rivalidad: [
      '{n}, hasta {m} te está ganando, imaginate.',
      '{n}, {m} ya te alcanzó. Yo que vos me preocupara.',
      '{n}, cuidado con {m}, que viene sin hacer ruido, pero es peligro.',
      '{n}, mucho hablar y {m} va igualito.',
      '{n} y {m}, aquí se va a terminar una amistad.',
      '{n}, si te gana {m}, yo me retiro del bingo.',
      '{n}, no te confiés, que {m} ya te está respirando en la nuca.',
      '{n}, ya tenés competencia: {m}. Se te acabó la tranquilidad.',
    ],
    racha: [
      '{n}, tres seguidos… ¿tenés conectes con el cantador o qué?',
      '{n}, qué casualidad que todos los números te salen a vos.',
      '{n}, a mí no me vean, yo no le estoy pasando las bolitas.',
      '{n} va en racha. Revísenle las mangas.',
    ],
    general: [
      '¿Estamos jugando bingo o estamos velando a alguien?',
      'Aquí hay varios que ya deberían estar rezando.',
      'Qué silencio, parece que estoy diciendo cuánto toca pagar de la cuenta.',
      'Se están acabando las bolitas y también las esperanzas.',
      'Hay unos que están a una bolita y otros que están a un milagro.',
      'Recuerden que la amistad termina donde comienza el premio.',
      'El que se fue al baño, que Dios lo acompañe.',
      'No me estén viendo así, yo solo canto las bolitas.',
      'Aquí hay gente que necesita otro cartón y otra vida.',
      'Agárrense, porque esto ya se puso bueno.',
    ],
    falso: [
      '{n} vio bingo donde no había. Revísenle la vista.',
      '{n}, ese cartón tiene más fe que números.',
      '{n} gritó bingo con mucha seguridad y cero números.',
      '{n}, el entusiasmo está, los números no.',
      '{n} jugó al bingo imaginario.',
    ],
    dormido: [
      '¡{n} perdió! Cinco segundos y ni cuenta se dio.',
      '{n}, tenías el bingo y preferiste seguir con el chisme.',
      '{n}, el premio era tuyo. Repito: ERA.',
      '{n}, te dormiste y aquí no damos segundas oportunidades.',
      '{n}, acabás de regalar el premio. Qué generoso.',
      '{n}, nunca había visto desperdiciar una oportunidad con tanta elegancia.',
      '{n}, hasta yo grité bingo por vos.',
      '{n}, acabás de hacer feliz a todos los demás.',
      '{n}, felicidades, acabás de inventar una nueva forma de perder.',
    ],
  },
  sinfiltro: {
    cerca1: [
      '{n}, te falta uno… y así andás en la vida, siempre a uno de lograrlo.',
      '{n}, ya casi te viene, aguantá tantito.',
      '{n}, a uno nomás y ya te tiemblan las piernas. Qué nervios, ¿verdad?',
      '{n}, si se te va esta, no le echés la culpa al cartón.',
      '{n}, ya estás punteando, no la vayás a cagar ahora.',
      '{n}, uno nomás. Ya andás oliendo el premio como zope.',
      '{n}, tanto que te costó llegar y ahí te vas a quedar, vas a ver.',
    ],
    cerca2: [
      '{n}, a dos de ganar y yo que pensaba que no servías para nada.',
      '{n}, se te está calentando el cartón, ponele hielo.',
      '{n}, a dos… como tus ex: cerquita pero no.',
      '{n}, ya te estás acercando y todos ya te están viendo feo.',
      '{n}, a dos números. Andá buscando con quién vas a compartir… mentira, con nadie.',
    ],
    sequia: [
      '{n}, tu cartón es como tu cuenta de banco: vacío.',
      '{n}, ni el santo de los imposibles te está ayudando.',
      '{n}, a vos te sale todo menos un número.',
      '{n}, ese cartón tiene menos acción que tu fin de semana.',
      '{n}, ¿y vos para qué viniste? ¿Por las pupusas?',
      '{n}, si la mala suerte fuera premio, ya te hubieras ganado tres.',
      '{n}, ni regalado te sale una, maje.',
    ],
    distraido: [
      '{n}, dejá de chatear con quien no debés y marcá tu cartón.',
      '{n}, ¿estás en el bingo o en tu mundo de ilusiones?',
      '{n}, tenés números sin marcar. Típico: todo lo dejás a medias.',
      '{n}, despertate, que ni en el trabajo te dormís así.',
      '{n}, se te pasan los números como se te pasan las indirectas.',
      '{n}, marcá, que no te voy a andar rogando.',
    ],
    ultimo: [
      '{n}, vas de último. Como siempre, pues.',
      '{n}, ni en la fila del banco quedás tan atrás.',
      '{n}, tu cartón da lástima. Le voy a hacer una colecta.',
      '{n}, el último en el bingo y el primero en la refri, ¿verdad?',
      '{n}, tanta fe y tan poquitos números.',
    ],
    rivalidad: [
      '{n} y {m}, empatados. Aquí se acaba la amistad y empiezan las indirectas.',
      '{n}, {m} te está ganando y ni se esforzó.',
      '{n}, si {m} te gana, mañana no te saluda nadie.',
      '{n}, {m} va igualito que vos, pero con más cara de ganador.',
      '{n} y {m}, ya pónganse a pelear de una vez.',
      '{n}, {m} ya te alcanzó. ¿Vas a dejar que te humille así?',
    ],
    racha: [
      '{n}, tres seguidos… ¿cuánto me vas a dar cuando ganés?',
      '{n}, esto ya huele a chanchullo. Yo no sé nada.',
      '{n}, tanta suerte no es normal. ¿A quién le vendiste el alma?',
      '{n} anda con una suerte que ni con trato con el diablo.',
    ],
    general: [
      'Aquí hay más gente sufriendo que en lunes por la mañana.',
      'Qué caras, parece que les estoy cobrando el aguinaldo.',
      'Se están acabando las bolitas y a varios ya no les quedan ni las ganas.',
      'Unos están a una bolita y otros a una confesión.',
      'La amistad termina donde empieza el premio. Y la decencia también.',
      'El que se fue al baño ya perdió, por si acaso.',
      'No me vean feo, yo nomás saco las bolas.',
      'Ya se puso caliente esto, abran las ventanas.',
      'Varios aquí necesitan otro cartón, otra vida y otra pareja.',
    ],
    falso: [
      '{n}, cantaste bingo como cantás en el karaoke: mal y con mucha seguridad.',
      '{n} gritó bingo y no tenía nada. Como sus promesas.',
      '{n}, ¿ves cosas? Andá a dormir.',
      '{n}, la emoción se te subió a la cabeza y los números no te bajaron.',
      '{n}, bingo falso. Ya sabíamos que eras de mentiritas.',
    ],
    dormido: [
      '¡{n} perdió por lento! Como en todo.',
      '{n}, tenías el bingo en la mano y lo soltaste. Clásico.',
      '{n}, cinco segundos te dimos. Cinco. Hasta un bolo reacciona más rápido.',
      '{n}, el premio era tuyo y lo dejaste ir como a tu ex.',
      '{n}, te dormiste. Ahora andá a llorar al baño.',
      '{n}, gracias por regalarnos el premio, de verdad.',
    ],
  },
}

export const frasesDe = (nivel, tipo) => F[nivel]?.[tipo] || F.bocon[tipo] || []

// Faltantes para completar la figura (la más cercana)
export function faltantes(cart, cantados, figuras) {
  const set = new Set(cantados)
  return Math.min(...figuras.map(fig => fig.filter(([f, c]) => cart[f][c] !== 0 && !set.has(cart[f][c])).length))
}

const al = l => l[Math.floor(Math.random() * l.length)]

// Elige un comentario según lo que está pasando. info[id] = { nombre, faltan, sinMarcar, racha, sequia }
// memoria = { usadas: [], ultimos: [] } (evita repetir frases y agarrarla siempre con el mismo)
export function comentar(nivel, info, memoria) {
  if (!nivel || nivel === 'no') return null
  const ids = Object.keys(info).filter(id => info[id].activo)
  if (!ids.length) return null
  const recientes = memoria.ultimos.slice(-2)
  const candidatos = []
  const sumar = (tipo, id, peso, m) => { if (!recientes.includes(id) || !id) candidatos.push({ tipo, id, peso, m }) }
  for (const id of ids) {
    const x = info[id]
    if (x.faltan === 1) sumar('cerca1', id, 6)
    else if (x.faltan === 2) sumar('cerca2', id, 4)
    if (x.sinMarcar >= 2) sumar('distraido', id, 4)
    if (x.racha >= 3) sumar('racha', id, 4)
    if (x.sequia >= 8) sumar('sequia', id, 3)
  }
  if (ids.length >= 3) {
    const orden = [...ids].sort((a, b) => info[b].faltan - info[a].faltan)
    if (info[orden[0]].faltan > info[orden[1]].faltan) sumar('ultimo', orden[0], 2)
  }
  if (ids.length >= 2) {
    const pares = []
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (info[ids[i]].faltan === info[ids[j]].faltan && info[ids[i]].faltan <= 4) pares.push([ids[i], ids[j]])
    if (pares.length) { const [a, b] = al(pares); sumar('rivalidad', a, 3, b) }
  }
  candidatos.push({ tipo: 'general', id: null, peso: 1 })
  // Sorteo con pesos
  let r = Math.random() * candidatos.reduce((n, c) => n + c.peso, 0)
  const c = candidatos.find(x => (r -= x.peso) < 0) || candidatos[0]
  const lista = frasesDe(nivel, c.tipo)
  const libres = lista.filter(f => !memoria.usadas.includes(f))
  const plantilla = al(libres.length ? libres : lista)
  memoria.usadas.push(plantilla)
  if (c.id) memoria.ultimos.push(c.id)
  const texto = plantilla.replaceAll('{n}', c.id ? info[c.id].nombre : '').replaceAll('{m}', c.m ? info[c.m].nombre : '')
  return { texto, tipo: c.tipo, id: c.id }
}

// Frase de evento (bingo falso / se durmió) sin repetir
export function fraseEvento(nivel, tipo, nombre, memoria) {
  const lista = frasesDe(nivel === 'no' ? 'educadito' : nivel, tipo)
  const libres = lista.filter(f => !memoria.usadas.includes(f))
  const p = al(libres.length ? libres : lista)
  memoria.usadas.push(p)
  return p.replaceAll('{n}', nombre)
}
