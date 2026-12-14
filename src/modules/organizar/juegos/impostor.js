// El impostor · palabras por categoría. Cada palabra trae una idea vaga (para el impostor)
// y pistas que usan los bots.
const p = (palabra, idea, ...pistas) => ({ p: palabra, idea, c: pistas })

export const CATEGORIAS_IMPOSTOR = [
  { id: 'lugares', nombre: 'Lugares de El Salvador', palabras: [
    p('Playa El Tunco', 'Un lugar con agua', 'Surf', 'Olas', 'Fiesta'), p('Volcán de Santa Ana', 'Un lugar alto', 'Cráter', 'Subida', 'Laguna'),
    p('Lago de Coatepeque', 'Un lugar para pasear el fin de semana', 'Lancha', 'Azul', 'Agua'), p('Suchitoto', 'Un pueblo con historia', 'Colonial', 'Empedrado', 'Lago'),
    p('Ruta de las Flores', 'Un paseo por varios lugares', 'Café', 'Juayúa', 'Pueblos'), p('Centro Histórico', 'Un lugar con mucha gente', 'Catedral', 'Plaza', 'Palacio'),
    p('Joya de Cerén', 'Algo muy antiguo', 'Ruinas', 'Ceniza', 'Maya'), p('Cerro Verde', 'Un lugar con naturaleza', 'Neblina', 'Mirador', 'Bosque'),
    p('Metrocentro', 'Un lugar techado', 'Tiendas', 'Cine', 'Comprar'), p('Mercado Central', 'Un lugar donde se compra', 'Puestos', 'Regatear', 'Frutas'),
    p('Puerto de La Libertad', 'Un lugar cerca del mar', 'Muelle', 'Mariscos', 'Pescado'), p('Panchimalco', 'Un pueblo cerca de la capital', 'Flores', 'Tradición', 'Pueblo'),
    p('El Boquerón', 'Un lugar alto cerca de la ciudad', 'Cráter', 'Frío', 'Volcán'), p('Tazumal', 'Algo muy antiguo', 'Pirámide', 'Chalchuapa', 'Maya'),
    p('Estadio Cuscatlán', 'Un lugar donde se grita', 'Fútbol', 'Selecta', 'Gol'),
  ] },
  { id: 'comidas', nombre: 'Comidas', palabras: [
    p('Pupusas', 'Algo que se come caliente', 'Curtido', 'Comal', 'Masa'), p('Yuca frita', 'Algo frito', 'Chicharrón', 'Curtido', 'Frita'),
    p('Tamales', 'Algo que se envuelve', 'Hoja', 'Masa', 'Navidad'), p('Panes con pollo', 'Algo de temporada', 'Salsa', 'Navidad', 'Pan'),
    p('Riguas', 'Algo hecho de maíz', 'Elote', 'Hoja', 'Dulce'), p('Atol de elote', 'Algo que se toma', 'Caliente', 'Taza', 'Dulce'),
    p('Sopa de pata', 'Algo que se come con cuchara', 'Caldo', 'Domingo', 'Res'), p('Quesadilla', 'Algo para la tarde', 'Postre', 'Queso', 'Café'),
    p('Empanadas de leche', 'Algo dulce', 'Plátano', 'Frita', 'Dulce'), p('Ceviche', 'Algo fresco', 'Limón', 'Pescado', 'Playa'),
    p('Pizza', 'Algo para compartir', 'Queso', 'Horno', 'Italia'), p('Hamburguesa', 'Comida rápida', 'Carne', 'Pan', 'Papas'),
    p('Tacos', 'Algo que se come con la mano', 'Tortilla', 'México', 'Salsa'), p('Sushi', 'Comida de otro país', 'Arroz', 'Japón', 'Palillos'),
    p('Mango verde', 'Algo que se vende en la calle', 'Alguashte', 'Limón', 'Sal'),
  ] },
  { id: 'famosos', nombre: 'Personajes famosos', palabras: [
    p('Shakira', 'Alguien que canta', 'Colombia', 'Caderas', 'Cantante'), p('Messi', 'Un deportista', 'Fútbol', 'Argentina', 'Barcelona'),
    p('Bad Bunny', 'Alguien que canta', 'Reguetón', 'Puerto Rico', 'Conejo'), p('Cristiano Ronaldo', 'Un deportista', 'Portugal', 'Goles', 'Siuuu'),
    p('Taylor Swift', 'Alguien muy famoso en el mundo', 'Cantante', 'Gira', 'Rubia'), p('Frida Kahlo', 'Una artista', 'Cejas', 'Pintora', 'México'),
    p('Chespirito', 'Alguien de la tele', 'Chavo', 'Barril', 'Televisión'), p('Mágico González', 'Un deportista', 'Fútbol', 'Cádiz', 'Leyenda'),
    p('Spider-Man', 'Un personaje de película', 'Telaraña', 'Héroe', 'Nueva York'), p('Harry Potter', 'Un personaje de libro', 'Mago', 'Lentes', 'Varita'),
    p('Mickey Mouse', 'Un personaje para niños', 'Ratón', 'Disney', 'Orejas'), p('Elon Musk', 'Un empresario', 'Cohetes', 'Tesla', 'Millonario'),
    p('Michael Jackson', 'Alguien de la música', 'Baile', 'Moonwalk', 'Guante'), p('Barbie', 'Un juguete', 'Rosado', 'Muñeca', 'Ken'),
    p('Superman', 'Un personaje de cómic', 'Capa', 'Volar', 'Héroe'),
  ] },
  { id: 'objetos', nombre: 'Objetos', palabras: [
    p('Paraguas', 'Algo que se usa afuera', 'Lluvia', 'Abrir', 'Mojado'), p('Hamaca', 'Algo para descansar', 'Siesta', 'Colgar', 'Descanso'),
    p('Licuadora', 'Algo de la cocina', 'Batido', 'Cocina', 'Ruido'), p('Control remoto', 'Algo de la sala', 'Tele', 'Botones', 'Sofá'),
    p('Cepillo de dientes', 'Algo del baño', 'Pasta', 'Mañana', 'Baño'), p('Plancha', 'Algo de la casa', 'Ropa', 'Caliente', 'Arrugas'),
    p('Guitarra', 'Algo que suena', 'Cuerdas', 'Música', 'Serenata'), p('Espejo', 'Algo de la casa', 'Reflejo', 'Mirarse', 'Vidrio'),
    p('Almohada', 'Algo del cuarto', 'Cama', 'Dormir', 'Suave'), p('Celular', 'Algo que se carga', 'Llamar', 'Pantalla', 'Batería'),
    p('Llaves', 'Algo que se lleva en el bolsillo', 'Puerta', 'Perder', 'Llavero'), p('Sombrilla de playa', 'Algo para el verano', 'Sol', 'Arena', 'Sombra'),
    p('Escoba', 'Algo para limpiar', 'Barrer', 'Piso', 'Bruja'), p('Cafetera', 'Algo de la cocina', 'Mañana', 'Café', 'Taza'),
    p('Mochila', 'Algo que se carga', 'Escuela', 'Cargar', 'Espalda'),
  ] },
  { id: 'situaciones', nombre: 'Situaciones comprometedoras', palabras: [
    p('Revisar el celular de tu pareja', 'Algo que se hace a escondidas', 'Celos', 'Escondidas', 'WhatsApp'), p('Llegar tarde a una boda', 'Algo que da pena', 'Iglesia', 'Reloj', 'Vergüenza'),
    p('Saludar a quien no te saludaba', 'Algo incómodo con otra persona', 'Mano', 'Pena', 'Saludo'), p('Dormirse en el bus', 'Algo que pasa cuando estás cansado', 'Ronquido', 'Parada', 'Cabeza'),
    p('Bostezar frente al jefe', 'Algo que pasa en el trabajo', 'Reunión', 'Sueño', 'Aburrido'), p('Olvidar el nombre de alguien', 'Algo incómodo con otra persona', 'Memoria', 'Incómodo', 'Nombre'),
    p('Mensaje al chat equivocado', 'Algo que pasa con el celular', 'Grupo', 'Error', 'Borrar'), p('Romperse el pantalón', 'Algo que da risa a los demás', 'Costura', 'Agacharse', 'Risas'),
    p('Cantar mal en el karaoke', 'Algo que pasa en una fiesta', 'Micrófono', 'Desafinado', 'Fiesta'), p('Caerse en público', 'Algo que da risa a los demás', 'Tropezar', 'Suelo', 'Risas'),
    p('Que te cachen viendo fotos viejas de alguien', 'Algo que pasa con el celular', 'Instagram', 'Like', 'Stalkear'), p('Decir «ya voy en camino» sin salir', 'Una mentira piadosa', 'Tráfico', 'Excusa', 'Tarde'),
  ] },
  { id: 'adultos', nombre: 'Solo para adultos', palabras: [
    p('Despedida de soltero', 'Una celebración', 'Fiesta', 'Novio', 'Amigos'), p('Luna de miel', 'Un viaje', 'Viaje', 'Recién casados', 'Hotel'),
    p('Cruda', 'Algo que pasa al día siguiente', 'Agua', 'Sábado', 'Cabeza'), p('Primera cita', 'Algo romántico', 'Nervios', 'Cena', 'Beso'),
    p('Motel', 'Un lugar', 'Habitación', 'Privado', 'Escondidas'), p('La ex', 'Una persona', 'Pasado', 'Celos', 'Mensajes'),
    p('Tequila', 'Algo que se toma', 'Limón', 'Sal', 'Shot'), p('Coqueteo', 'Algo romántico', 'Mirada', 'Sonrisa', 'Piropo'),
    p('Infidelidad', 'Algo que se esconde', 'Engaño', 'Secreto', 'Celos'), p('Chisme', 'Algo que se cuenta', 'Vecina', 'Secreto', 'Rumor'),
    p('Lencería', 'Algo que se usa', 'Encaje', 'Regalo', 'Rojo'), p('Beso', 'Algo romántico', 'Labios', 'Pareja', 'Romántico'),
  ] },
]
export const TODAS_IMPOSTOR = { id: 'todas', nombre: 'Todas mezcladas' }
export const categoriaImpostor = id => CATEGORIAS_IMPOSTOR.find(c => c.id === id) || TODAS_IMPOSTOR

// Pistas vagas que usa un bot cuando es el impostor
export const PISTAS_VAGAS = ['Interesante', 'Grande', 'Bonito', 'Me gusta', 'Común', 'Especial', 'Rico', 'Famoso', 'Clásico', 'Popular']

export const FRASES_IMPOSTOR_GANA = [
  'Engañó a todos con cara de santo.',
  'Actuación digna de telenovela.',
  'Nadie sospechó nada. Preocupante.',
  'Ese sí tiene futuro en la política.',
]
export const FRASES_GRUPO_GANA = [
  'Lo cacharon. Mejor suerte en la próxima.',
  'Se le notó en la cara.',
  'El grupo no perdona.',
  'Ni disimulando se salvó.',
]
