// El impostor · palabras por categoría. Cada palabra trae pistas que usan los bots.
const p = (palabra, ...pistas) => ({ p: palabra, c: pistas })

export const CATEGORIAS_IMPOSTOR = [
  { id: 'lugares', nombre: 'Lugares de El Salvador', palabras: [
    p('Playa El Tunco', 'Surf', 'Olas', 'Fiesta'), p('Volcán de Santa Ana', 'Cráter', 'Subida', 'Laguna'),
    p('Lago de Coatepeque', 'Lancha', 'Azul', 'Agua'), p('Suchitoto', 'Colonial', 'Empedrado', 'Lago'),
    p('Ruta de las Flores', 'Café', 'Juayúa', 'Pueblos'), p('Centro Histórico', 'Catedral', 'Plaza', 'Palacio'),
    p('Joya de Cerén', 'Ruinas', 'Ceniza', 'Maya'), p('Cerro Verde', 'Neblina', 'Mirador', 'Bosque'),
    p('Metrocentro', 'Tiendas', 'Cine', 'Comprar'), p('Mercado Central', 'Puestos', 'Regatear', 'Frutas'),
    p('Puerto de La Libertad', 'Muelle', 'Mariscos', 'Pescado'), p('Panchimalco', 'Flores', 'Tradición', 'Pueblo'),
    p('El Boquerón', 'Cráter', 'Frío', 'Volcán'), p('Tazumal', 'Pirámide', 'Chalchuapa', 'Maya'),
    p('Estadio Cuscatlán', 'Fútbol', 'Selecta', 'Gol'),
  ] },
  { id: 'comidas', nombre: 'Comidas', palabras: [
    p('Pupusas', 'Curtido', 'Comal', 'Masa'), p('Yuca frita', 'Chicharrón', 'Curtido', 'Frita'),
    p('Tamales', 'Hoja', 'Masa', 'Navidad'), p('Panes con pollo', 'Salsa', 'Navidad', 'Pan'),
    p('Riguas', 'Elote', 'Hoja', 'Dulce'), p('Atol de elote', 'Caliente', 'Taza', 'Dulce'),
    p('Sopa de pata', 'Caldo', 'Domingo', 'Res'), p('Quesadilla', 'Postre', 'Queso', 'Café'),
    p('Empanadas de leche', 'Plátano', 'Frita', 'Dulce'), p('Ceviche', 'Limón', 'Pescado', 'Playa'),
    p('Pizza', 'Queso', 'Horno', 'Italia'), p('Hamburguesa', 'Carne', 'Pan', 'Papas'),
    p('Tacos', 'Tortilla', 'México', 'Salsa'), p('Sushi', 'Arroz', 'Japón', 'Palillos'),
    p('Mango verde', 'Alguashte', 'Limón', 'Sal'),
  ] },
  { id: 'famosos', nombre: 'Personajes famosos', palabras: [
    p('Shakira', 'Colombia', 'Caderas', 'Cantante'), p('Messi', 'Fútbol', 'Argentina', 'Barcelona'),
    p('Bad Bunny', 'Reguetón', 'Puerto Rico', 'Conejo'), p('Cristiano Ronaldo', 'Portugal', 'Goles', 'Siuuu'),
    p('Taylor Swift', 'Cantante', 'Gira', 'Rubia'), p('Frida Kahlo', 'Cejas', 'Pintora', 'México'),
    p('Chespirito', 'Chavo', 'Barril', 'Televisión'), p('Mágico González', 'Fútbol', 'Cádiz', 'Leyenda'),
    p('Spider-Man', 'Telaraña', 'Héroe', 'Nueva York'), p('Harry Potter', 'Mago', 'Lentes', 'Varita'),
    p('Mickey Mouse', 'Ratón', 'Disney', 'Orejas'), p('Elon Musk', 'Cohetes', 'Tesla', 'Millonario'),
    p('Michael Jackson', 'Baile', 'Moonwalk', 'Guante'), p('Barbie', 'Rosado', 'Muñeca', 'Ken'),
    p('Superman', 'Capa', 'Volar', 'Héroe'),
  ] },
  { id: 'objetos', nombre: 'Objetos', palabras: [
    p('Paraguas', 'Lluvia', 'Abrir', 'Mojado'), p('Hamaca', 'Siesta', 'Colgar', 'Descanso'),
    p('Licuadora', 'Batido', 'Cocina', 'Ruido'), p('Control remoto', 'Tele', 'Botones', 'Sofá'),
    p('Cepillo de dientes', 'Pasta', 'Mañana', 'Baño'), p('Plancha', 'Ropa', 'Caliente', 'Arrugas'),
    p('Guitarra', 'Cuerdas', 'Música', 'Serenata'), p('Espejo', 'Reflejo', 'Mirarse', 'Vidrio'),
    p('Almohada', 'Cama', 'Dormir', 'Suave'), p('Celular', 'Llamar', 'Pantalla', 'Batería'),
    p('Llaves', 'Puerta', 'Perder', 'Llavero'), p('Sombrilla de playa', 'Sol', 'Arena', 'Sombra'),
    p('Escoba', 'Barrer', 'Piso', 'Bruja'), p('Cafetera', 'Mañana', 'Café', 'Taza'),
    p('Mochila', 'Escuela', 'Cargar', 'Espalda'),
  ] },
  { id: 'situaciones', nombre: 'Situaciones comprometedoras', palabras: [
    p('Revisar el celular de tu pareja', 'Celos', 'Escondidas', 'WhatsApp'), p('Llegar tarde a una boda', 'Iglesia', 'Reloj', 'Vergüenza'),
    p('Saludar a quien no te saludaba', 'Mano', 'Pena', 'Saludo'), p('Dormirse en el bus', 'Ronquido', 'Parada', 'Cabeza'),
    p('Bostezar frente al jefe', 'Reunión', 'Sueño', 'Aburrido'), p('Olvidar el nombre de alguien', 'Memoria', 'Incómodo', 'Nombre'),
    p('Mensaje al chat equivocado', 'Grupo', 'Error', 'Borrar'), p('Romperse el pantalón', 'Costura', 'Agacharse', 'Risas'),
    p('Cantar mal en el karaoke', 'Micrófono', 'Desafinado', 'Fiesta'), p('Caerse en público', 'Tropezar', 'Suelo', 'Risas'),
    p('Que te cachen viendo fotos viejas de alguien', 'Instagram', 'Like', 'Stalkear'), p('Decir «ya voy en camino» sin salir', 'Tráfico', 'Excusa', 'Tarde'),
  ] },
  { id: 'adultos', nombre: 'Solo para adultos', palabras: [
    p('Despedida de soltero', 'Fiesta', 'Novio', 'Amigos'), p('Luna de miel', 'Viaje', 'Recién casados', 'Hotel'),
    p('Cruda', 'Agua', 'Sábado', 'Cabeza'), p('Primera cita', 'Nervios', 'Cena', 'Beso'),
    p('Motel', 'Habitación', 'Privado', 'Escondidas'), p('La ex', 'Pasado', 'Celos', 'Mensajes'),
    p('Tequila', 'Limón', 'Sal', 'Shot'), p('Coqueteo', 'Mirada', 'Sonrisa', 'Piropo'),
    p('Infidelidad', 'Engaño', 'Secreto', 'Celos'), p('Chisme', 'Vecina', 'Secreto', 'Rumor'),
    p('Lencería', 'Encaje', 'Regalo', 'Rojo'), p('Beso', 'Labios', 'Pareja', 'Romántico'),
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
