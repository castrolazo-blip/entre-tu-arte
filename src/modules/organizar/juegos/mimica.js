// Mimos y muecas · palabras para actuar sin hablar. Fáciles = 1 punto, difíciles = 2.
export const FACILES = [
  'Perro', 'Gato', 'Gallina', 'Elefante', 'Mono', 'Pato', 'Vaca', 'Serpiente', 'Conejo', 'Caballo',
  'Pez', 'León', 'Rana', 'Pájaro', 'Cangrejo', 'Pingüino', 'Canguro', 'Mosquito', 'Tiburón', 'Oso',
  'Dormir', 'Comer', 'Nadar', 'Bailar', 'Correr', 'Llorar', 'Reír', 'Cantar', 'Bostezar', 'Estornudar',
  'Manejar', 'Barrer', 'Cocinar', 'Bañarse', 'Peinarse', 'Cepillarse los dientes', 'Lavar ropa', 'Saltar la cuerda', 'Leer', 'Escribir',
  'Pescar', 'Martillar', 'Aplaudir', 'Saludar', 'Abrazar', 'Besar', 'Tocar la puerta', 'Tomar una foto', 'Hablar por teléfono', 'Escalar',
  'Guitarra', 'Piano', 'Tambor', 'Trompeta', 'Fútbol', 'Béisbol', 'Boxeo', 'Básquetbol', 'Bicicleta', 'Avión',
  'Tren', 'Barco', 'Moto', 'Helicóptero', 'Paraguas', 'Tijeras', 'Escoba', 'Martillo', 'Reloj', 'Lentes',
  'Sombrero', 'Zapatos', 'Pupusa', 'Helado', 'Sandía', 'Banano', 'Elote', 'Pizza', 'Café', 'Pastel',
  'Doctor', 'Policía', 'Bombero', 'Payaso', 'Mago', 'Cocinero', 'Maestro', 'Pirata', 'Bebé', 'Abuelito',
  'Lluvia', 'Sol', 'Frío', 'Calor', 'Viento', 'Fantasma', 'Zombi', 'Robot', 'Superhéroe', 'Selfie',
]

export const DIFICILES = [
  'Vergüenza', 'Celos', 'Nostalgia', 'Aburrimiento', 'Sorpresa', 'Miedo', 'Orgullo', 'Enamorado', 'Confusión', 'Resaca',
  'Terremoto', 'Volcán', 'Arcoíris', 'Tormenta', 'Eclipse', 'Huracán', 'Cascada', 'Tráfico', 'Apagón', 'Fila del banco',
  'Astronauta', 'Dentista', 'Peluquero', 'Fotógrafo', 'Carpintero', 'Mesero', 'Árbitro', 'Paracaidista', 'Malabarista', 'Detective',
  'Titanic', 'El Rey León', 'Harry Potter', 'Spider-Man', 'Toy Story', 'Frozen', 'Tarzán', 'Batman', 'Shrek', 'Star Wars',
  'El Chavo del 8', 'Cenicienta', 'Pinocho', 'La Sirenita', 'Rápidos y furiosos', 'Jurassic Park', 'Los Simpson', 'Superman', 'Avatar', 'Mi pobre angelito',
  'Lavar los platos con prisa', 'Ponerse lentes de contacto', 'Cambiar una llanta', 'Inflar un globo', 'Planchar una camisa', 'Armar un rompecabezas', 'Buscar las llaves', 'Pagar la cuenta', 'Hacer una piñata', 'Envolver un regalo',
  'Pescar en lancha', 'Montar a caballo', 'Patinar en hielo', 'Surfear', 'Jugar boliche', 'Hacer yoga', 'Levantar pesas', 'Jugar ajedrez', 'Tirar penales', 'Remar en kayak',
  'Primera cita', 'Entrevista de trabajo', 'Boda', 'Graduación', 'Mudanza', 'Cumpleaños sorpresa', 'Velorio', 'Baby shower', 'Posada navideña', 'Año nuevo',
  'Wifi', 'Contraseña', 'Mensaje de voz', 'Batería baja', 'Videollamada', 'Like', 'Influencer', 'Captura de pantalla', 'Bluetooth', 'Recalculando ruta',
  'Microondas', 'Lavadora', 'Semáforo', 'Ascensor', 'Escalera eléctrica', 'Cajero automático', 'Montaña rusa', 'Rueda de Chicago', 'Tobogán', 'Carrusel',
]

export const RONDAS_MIMICA = [
  { n: 1, faciles: 4, dificiles: 0, texto: '4 fáciles' },
  { n: 2, faciles: 2, dificiles: 2, texto: '2 fáciles y 2 difíciles' },
  { n: 3, faciles: 0, dificiles: 4, texto: '4 difíciles' },
]
export const SEG_PALABRA = 10
export const puntosPalabra = w => (w.dif ? 2 : 1)
export const EQUIPOS = { A: { nombre: 'Equipo Rojo', emoji: '🔴', color: '#e5484d' }, B: { nombre: 'Equipo Azul', emoji: '🔵', color: '#3b82f6' } }
