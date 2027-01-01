# Si nos organizamos!

Aplicación **independiente** para encontrar la fecha en que todos pueden. Usa la misma base técnica que Entre tu Arte
(Vite + React + Supabase), pero no comparte datos, marca ni pantallas con la tienda.

- Código: `src/modules/organizar/` · Base de datos: `supabase/migrations/20261112000000_si_nos_organizamos.sql` (prefijo `sno_`)
- Participante: `https://entretuarte.com/organizar/mi?c=ENLACE` (sin cuenta ni contraseña)
- Administrador: `https://entretuarte.com/organizar/panel` (mismo correo y contraseña que el panel de Entre tu Arte)

## Activar (una sola vez)
Supabase › proyecto de Entre tu Arte › SQL Editor › pegar todo el archivo de la migración › Run.
Se puede ejecutar más de una vez. El administrador de Entre tu Arte queda como administrador general.

## Cómo funciona
1. **Participantes**: se registran una sola vez con nombre y teléfono. Cada uno tiene un enlace privado,
   largo e imposible de adivinar. El botón 🔄 genera uno nuevo y el anterior deja de funcionar al instante.
   **Agregar desde contactos** (en Participantes y en los invitados del evento): en Android abre la agenda
   y se eligen varios a la vez; en iPhone se comparte el contacto como archivo .vcf y se sube. Antes de guardar
   se ve la lista; los que ya están (mismo teléfono o nombre) se saltan. Desde el evento quedan invitados.
2. **Evento**: nombre, período, días permitidos, horario («7:00 p. m. en adelante» o con hora final),
   fecha límite e invitados. Puede haber muchos eventos a la vez, cada uno con sus invitados.
3. **Disponibilidad**: cada invitado abre su enlace y toca los días que **no** puede (solo a esa hora o todo el día),
   y luego «Listo». Hasta que confirma, cuenta como **sin respuesta**, nunca como disponible.
4. **Calendario compartido**: los bloqueos son de la persona, no del evento. Un bloqueo se aplica solo a todos sus
   eventos cuyo horario choque (ocupado de 3 a 5 p. m. no afecta un evento de 7 p. m.).
5. **Resultados**: el panel ordena las fechas (100 % primero, luego las de mayor asistencia), con vista de lista,
   de calendario y resumen por día de la semana.
6. **Votación**: el administrador elige 2 a 6 fechas y abre la votación. Un voto por persona (se puede cambiar).
   Si hay empate: confirmar una o abrir una segunda ronda solo con las empatadas.
7. **Confirmación**: los invitados ven la fecha con botones para Google Calendar e iPhone/Outlook (.ics).
8. **WhatsApp**: cada invitado tiene botones con el mensaje listo (invitar, recordar, pedir voto, avisar fecha).

## Amigo secreto (dentro de cada evento)
En el detalle del evento › **Agregar amigo secreto** (monto, fecha del intercambio y mensaje, opcionales).
Participan los invitados del evento: si se invita o quita a alguien, se ajusta solo. También se puede sacar a
alguien solo del amigo secreto (sigue invitado) o volver a agregarlo. Si ya se sorteó, NO se vuelve a sortear:
al sacar a X, quien le regalaba pasa a regalarle a quien X tenía; al agregar a N, entra al círculo entre dos
personas. Solo quienes cambian quedan como «No ha visto» para avisarles (`20261126000000_amigo_sin_resortear.sql`). **Sortear** reparte al azar en un círculo: nadie se saca a sí mismo.
Cada participante abre el evento con su enlace y toca «Descubrir» para ver a quién le tocó y su lista de deseos.
La lista de deseos es general de cada persona (`sno_personas.deseo`): se escribe una vez y sirve para todos sus sorteos.
Las asignaciones (`sno_sorteo_asignaciones`) no tienen reglas de lectura: ni el panel las muestra; solo dice
quién ya vio la suya. Base de datos: `supabase/migrations/20261113000000_amigo_secreto.sql`.

- **Lista de deseos por evento:** cada amigo secreto tiene su propia lista (se guarda en `sno_sorteo_participantes.deseo`). La que escribís en «Fiesta Familia Castro» no aparece en «Santa Rosa Fit». Quien te regala ve la lista de ese evento. Al instalar el cambio, la lista general que ya existía se copió a cada sorteo de la persona para no perderla. Migración `20261220000000_deseo_por_sorteo.sql`.

## Quién lleva qué (encargados, dentro de cada evento)
En el detalle del evento: lista de encargos (sugeridos: comida, pastel, carne, arroz, hielo, vino, cerveza,
mesas, casa, limpieza… o los propios), cada uno con «1 persona», «varias: hasta N» o «varias: sin límite» y un detalle opcional. Los invitados se apuntan con
«Yo lo llevo» desde su enlace, o el administrador asigna. Esta lista sí la ven todos los invitados del evento
(primer nombre de cada responsable). «Enviar al grupo» manda la lista con lo que falta.
Base de datos: `supabase/migrations/20261114000000_encargados.sql`.

## ¿Qué comemos? (dentro de cada evento)
1. ¿Cocinamos, pedimos o mandamos hacer? Que voten los invitados («Que voten») o decidirlo directo.
2. Si se cocina o se pide: se eligen opciones de menú (pizza, pupusas, carne asada… o propias) y se vota.
   Si se manda hacer: no hay votación; el administrador puede escribir el plato que se decidió (si no, «lo acordamos en el evento").
Un voto por persona; los invitados ven los conteos, nunca quién votó qué. En empate decide el administrador
(«Elegir»). Base de datos: `supabase/migrations/20261115000000_que_comemos.sql`.

## Gastos (dentro de «Quién lleva qué»)
Quien lleva algo anota en su enlace cuánto gastó («¿Cuánto gastaste?»); el administrador también puede anotarlo
tocando el monto junto al nombre. La app suma, divide entre los invitados que pagan (se puede destildar a alguien)
y calcula quién le paga a quién con el menor número de pagos, al centavo. Los montos y el cuadre los ven todos los
invitados del evento. Base de datos: `supabase/migrations/20261116000000_gastos.sql`.

**Partes de la cuenta (quién no paga qué):** en «La cuenta», el administrador toca el nombre de una persona y ve
cuánto le toca de cada cosa (carne, postre…). Destildando una cosa, esa persona no la paga (ej.: Ivonne no come
carne) y su parte se reparte entre los demás. Si alguien no paga nada, se destilda la casilla de la derecha. El
invitado ve su propio desglose («no paga» en lo que se le quitó) y el mensaje al grupo agrega «No pagan». Lo que se
gastó sin anotarse en ninguna cosa se reparte entre todos como «Otros gastos».
Base de datos: `supabase/migrations/20261221000000_partes_cuenta.sql`.

## Recordatorio del evento (fecha confirmada)
Cuando la fecha está confirmada, todavía no pasó y hay lista de «Quién lleva qué», el botón grande del evento
pasa a ser «⏰ Recordatorio al grupo»: cuánto falta, qué lleva cada quien y qué cosas siguen pendientes.
En «Invitados», cada uno tiene «Recordar» (a 7 días o menos aparece primero): lo que lleva esa persona,
lo que falta y su enlace para apuntarse.

## Respuestas heredadas y eventos confirmados
- Fecha por fecha: cada día del evento que la persona ya cubrió al confirmar otro evento (que incluye ese día y
  un horario igual o más amplio) cuenta como respondido. Si entre todos sus eventos cubre todas las fechas
  futuras, queda como «Respondió (de otro evento)»; si no, el panel dice «Le faltan N días» y el recordatorio
  le pide confirmar solo esos días (`20261118000000_herencia_por_fecha.sql`).
- Un evento confirmado cuenta como «no puede» para sus invitados en los demás eventos si el horario choca; en el
  calendario del invitado aparece con 🎉 y no se puede desmarcar.
Base de datos: `supabase/migrations/20261117000000_herencia_y_conflictos.sql`.

## Rifas (dentro de cada evento)
En el detalle del evento › **Rifas** › Nueva rifa: premio y quién participa (vienen marcados los que entran en la
cuenta de gastos). **Rifar**: se elige al ganador al azar (crypto del navegador) entre los participantes.
Todos los invitados ven el premio y su resultado: «¡Sos el ganador!», «¡Seguí participando!» o «No participaste».
No usa tablas nuevas: cada rifa se guarda como un encargo con detalle `rifa|N|+ids` o `rifa|N|-ids` (primeros 8
caracteres de cada persona incluida o excluida) y el ganador como su responsable. Se puede volver a rifar o borrar.

## Álbum de fotos (dentro de cada evento)
Panel › evento › **Álbum**: abrir el álbum y elegir cuántas fotos sube cada persona (1 a 20); se puede cerrar.
Cada invitado toma sus fotos con la cámara de la app («Crea tu recuerdo», como una cámara desechable; si el navegador no deja usarla, se abre la cámara del teléfono) o las sube de su galería con «Subir de tu galería» (varias a la vez y sin límite: el máximo por persona cuenta solo las tomas de la cámara; tope de seguridad de 300 por persona; se achican a 2000 px); todos ven el álbum con el nombre de quien
subió cada una y las guardan en su teléfono («Guardar en mi teléfono» abre el menú de compartir; en computadora
se descargan). Cada invitado puede guardar todas o elegir algunas («Elegir fotos» → tocarlas → «Guardar N»). El organizador puede descargarlas todas en .zip, elegir algunas para descargarlas o borrarlas («Elegir fotos» → «Descargar N» o «Borrar N») y borrarlas todas con «Eliminar todas». El panel muestra cuánto ocupa el álbum y, si hay archivos sueltos (fotos que un invitado borró, que salen del álbum pero dejan el archivo guardado), el enlace «Liberar espacio» los elimina (requiere el SQL 20261224000000_album_limpieza). Las fotos se guardan en el
almacenamiento público «sno-fotos»; el público solo puede subir a eventos con álbum abierto y la base valida el
máximo por persona. Base de datos: `supabase/migrations/20261214000000_album_fotos.sql`.

## Juegos: Bingo «El que se duerme pierde» (dentro de cada evento)

- El organizador abre **🎮 Juegos** en el evento y es el anfitrión: elige la figura (tablero lleno, L, X, línea horizontal o vertical, 4 esquinas, cruz, diagonal), el premio, si canta a mano o automático (3, 5, 7 o 10 s), la voz (femenina, masculina o sin voz), el tiempo para cantar ¡BINGO! (3, 5 o 10 s), el castigo por bingo falso y frases propias.
- Cada invitado entra con su enlace a **🎮 Juegos** y recibe un cartón distinto (75 números, centro libre). Marca a mano; la app lleva la cuenta de todos los cartones.
- Al completar la figura empieza un reloj oculto: si canta a tiempo, todas las pantallas muestran «¡Laura ganó!». Si no, «¡Laura se durmió y perdió!» con una frase al azar, y el juego sigue.
- Bingo falso: «¡Bingo falso de Ricky!» y, con el castigo activado, se queda dos rondas sin marcar.
- **Cantor animador** (opción «Personalidad del cantor»): cada 3 a 5 bolitas dice un comentario con el nombre de alguien, según lo que pasa en la partida: le falta 1 (suspenso) o 2 (ánimo), lleva 8 bolitas sin pegarle a una, tiene números salidos sin marcar (cada teléfono le avisa al anfitrión qué marcó), va de último, dos van empatados (rivalidad), o lleva 3 seguidos («¿tenés conectes con el cantador?»). No repite frases en la partida, no la agarra siempre con el mismo y nunca comenta justo cuando alguien completó (sería delatarlo). Las frases de bingo falso y de «se durmió» también salen de su personalidad, salvo que el anfitrión escriba las suyas.
  - Personalidades: 🤐 Callado (solo números) · 😇 Educadito (amable y familiar) · 😏 Bocón (burlón y competitivo) · 😈 Sin filtro (malicioso, doble sentido, para amigos de confianza).
  - El comentario sale como globito 🎙️ en los teléfonos, en el panel y en la TV, y la voz lo dice después del número. Frases en `juegos/cantor.js`.
- **Voz de este aparato:** debajo de «Voz del cantor» (y en la TV, al activar la voz) se elige la voz de ese teléfono o tele, con «Probar». En automático usa la más natural que haya (las ✨ Natural/Online/mejoradas) y ya no fuerza el tono, que era lo que la hacía sonar a robot. La elección se guarda en cada aparato y sirve para todos los juegos.
- **Conectar TV con código:** en la tele se abre **entretuarte.com/tv** (fácil de escribir con el control) y sale un código de 4 números. En el teléfono: 🎮 Juegos › Sí, hay TV › **Conectar TV**, se escribe el código y la tele se conecta sola al evento (sirve para todos los juegos). Código equivocado: avisa «No encontré esa tele». Dentro de esa ventana también hay un QR para tablets o teléfonos conectados a la tele.
- **¿Hay TV?** «Sin TV» (por defecto): tu teléfono canta y cada invitado puede ver en el suyo los números que salieron. «Con TV»: aparece el enlace «Modo TV»; el enlace se abre en el navegador de la tele: bola grande, tablero de 75 y los carteles. «Activar voz» hace que la tele cante los números.
- Funciona en vivo (Supabase Realtime), sin tablas nuevas ni SQL. La partida vive en el teléfono del anfitrión: si recarga la página, sigue donde iba.

## Juegos: Adivina la marca

- En **🎮 Juegos** el organizador elige **Adivina la marca**: categoría (todas, comida y bebida, tecnología, ropa y deporte, autos, de El Salvador), tiempo por turno (20, 30, 45 o 60 s) y desde qué ronda se puede pedir pista (3, 5 o 7). Si también juega, elige «Sí, juego como …» y en su pantalla no ve su marca.
- Cada jugador recibe una marca secreta. En su teléfono ve el tablero con los nombres de todos: tocar un nombre muestra esa marca en grande; la suya dice «❓ Tu marca es secreta».
- En su turno pregunta cosas de sí o no. Cuando acierta, cualquiera abre su nombre, toca «✅ ¡Adivinó!» y confirma con «Sí, adivinó»; sale el cartel para todos y el turno pasa.
- **¿Cuándo termina?** (configuración): «Cuando alguien adivina» (por defecto, ideal con muchos jugadores), «Cuando hay podio (3)» o «Hasta el último». Nunca se anuncia quién perdió: el cartel y la voz dicen quién adivinó y quién ganó. Al final se muestran las marcas de los demás, sin decir que perdieron. La voz sale del teléfono del administrador (ahí se puede conectar un parlante Bluetooth).
- **Pantallas limpias durante la partida:** en *tu turno* solo ves el reloj y la guía de tipos (y «Pedir pista» cuando ya se puede). Si *no es tu turno* ves de quién es, el reloj, su marca en grande y el botón «✅ ¡Adivinó!» (con «¿Seguro?» Sí/No), más un «Pausar» chiquito. La lista de jugadores y el ranking salen antes de empezar y al final. El turno termina solo con el reloj (el anfitrión puede pasarlo desde su panel).
- **Guía para preguntar:** en cada turno sale la lista de tipos de marca (🥤 bebida · 🍫 comida · 🍔 restaurante o café · 🛒 tienda o súper · 🚗 transporte · ⛽ para el carro · 💻 tecnología · 📱 app o internet · 👕 moda · ⌚ accesorio · 📶 servicio · 📰 periódico) **sin decir cuál es**. El jugador pregunta «¿soy transporte?» y, según le contestan, toca el tipo: una vez ❌ (no es), otra ✅ (sí es), otra lo deja sin marcar. Los demás teléfonos y la TV ven cómo va. Se apaga en la configuración. Toda marca cabe en uno de los tipos: `scripts/revisar-marcas.mjs` lo revisa antes de cada publicación y no deja publicar si falta una.
- **Adivinó al filo:** si acertó justo cuando se le acabó el tiempo (o ya había tocado «Terminar mi turno»), todavía se le puede marcar durante 20 segundos, aunque ya haya empezado el turno de otro. El teléfono reenvía el «adivinó» hasta que el anfitrión lo anota y, si no le llega, avisa.
- **Pista:** después de las rondas elegidas (5 por defecto), en su turno puede pedir una pista por ronda. La app sortea la pregunta y quién la contesta; esa persona ve la marca en su pantalla. El turno se alarga para escuchar la respuesta.
- **¿Hay TV?** «Sin TV» (por defecto): todo se ve en los teléfonos y el del organizador anuncia en voz alta turnos, pistas y quién adivinó. «Con TV»: la TV muestra el turno, el reloj, la pista y los que ya adivinaron, nunca la marca de quien está jugando. El juego termina cuando queda uno sin adivinar.

- **Entre turnos (2 s):** al terminar un turno (tiempo, «Terminar mi turno», «Pasar turno» o alguien adivinó) todos ven «Terminó el turno de X · 👉 Le toca a Y» (o «¡Te toca a vos!») durante 2 segundos; después arranca el reloj y la voz dice «Turno de Y».
- **Pausa:** cualquier jugador puede tocar «Pausar (alguien se paró)»; todos ven «⏸️ Juego en pausa · lo pausó X» con «Seguir el juego», y el reloj se congela. El anfitrión también puede pausar desde el panel.
- **Pantalla encendida:** mientras hay partida, el panel del anfitrión pide que no se apague la pantalla (en todos los juegos). Si igual se congela, los invitados ven «⏳ Esperando al anfitrión… Pedile que abra el panel». Consejo: si el anfitrión juega, que juegue desde el panel («¿Vos también jugás?»), no desde su enlace de invitado.

## Juegos: El impostor

- Categorías: Lugares de El Salvador, Comidas, Personajes famosos, Objetos, Situaciones comprometedoras, Solo para adultos o todas mezcladas. Tiempo por pista: sin tiempo (por defecto) o 10, 15 o 20 s y vueltas antes de votar (1, 2 o 3). Mínimo 3 jugadores.
- Todos ven la misma palabra (tapada hasta que la tocan) menos uno, que ve «🤫 Sos el impostor», la categoría y una **idea vaga** (por ejemplo «Algo que suena» para «Guitarra»; se puede apagar en la configuración).
- Por turnos, cada uno escribe su pista, la dice en voz alta y toca «Listo» (no se activa sin escribir). Sin tiempo, el turno espera; el organizador puede «Pasar turno».
- Después todos votan en su teléfono (nadie ve a quién votó cada uno hasta el final). Empate o inocente expulsado: gana el impostor. Si descubren al impostor, tiene 20 s para elegir la palabra entre 6 opciones; si acierta, se salva.
- Marcador de la noche: el grupo suma 1 punto cada uno cuando gana; el impostor suma 3.

## Juegos: El más rápido

- Categorías: Cultura general, El Salvador, Música, Deportes, Cine y TV o todas mezcladas (30 preguntas por categoría, 150 en total). 5, 10, 15 o 20 preguntas de 10, 15 o 20 s.
- No se repiten las preguntas de las partidas anteriores hasta que se acaben las nuevas (se recuerda en el teléfono o compu del organizador).
- La misma pregunta aparece en todos los teléfonos con 4 opciones de colores. Acertar da 500 puntos y hasta 500 más según la rapidez.
- Después de cada pregunta se ve la respuesta correcta y la tabla de posiciones; a los 7 s pasa sola a la siguiente (o con «Siguiente»).

## Juegos: Bachillerato Stop
El administrador elige categorías (8 de base y otras opcionales), tiempo por letra (30 s a 2 min), cuántas letras y si
entran las difíciles (K, Ñ, Q, W, X, Y, Z). Sale una letra al azar sin repetir. Cada quien ve una categoría a la vez:
escribe y toca «Siguiente», o «Paso» si no sabe; al terminar vuelve sola a las vacías. Quien llena todo toca
«¡Bachillerato Stop!» y los demás tienen 5 segundos. Revisión categoría por categoría: la app sugiere 10 (única),
5 (repetida) o 0 (vacía o no empieza con la letra) y el administrador corrige con los botones 10, 5 y 0.
Si alguien no conoce una palabra o cree que no existe, toca «🤔 Dudar» (nadie sabe quién fue). Todos menos quien la
escribió votan «Sí vale» o «No vale» en 20 segundos (votos secretos, solo se ven los totales). Gana la mayoría:
si gana «No» la palabra queda en 0; en empate se queda. Mientras se vota no se pasa de categoría.
Para que cuente en el ranking hay que ejecutar una vez `supabase/migrations/20261216000000_juego_stop.sql`.

## Juegos: modo prueba (para probar solo)

- En la configuración de cada juego: **«¿Vos también jugás?» → «Sí, juego como …»** y **«Sumar 3 jugadores de prueba (bots)»**. Con eso alcanza un solo teléfono.
- **Bingo:** tu cartón y tu botón ¡BINGO! aparecen en el panel, arriba de los controles. Los bots cantan a tiempo 4 de cada 10 veces (las otras «se duermen») y a veces hacen bingo falso.
- **Adivina la marca:** los bots toman su turno solos, piden pista y adivinan con más chance a medida que pasan las rondas. Como no pueden contestarte de viva voz, en tu turno escribís tu respuesta y la app te dice si acertaste. Si una pista le toca a un bot, te da la inicial y el número de letras.
- Quitá los bots con «Quitar los jugadores de prueba» antes de jugar en serio.

## Juegos: resumen de la noche y ranking
Requiere ejecutar una vez `supabase/migrations/20261215000000_juegos_ranking.sql` en el SQL Editor.
Cada partida que termina (Bingo con ganador, Marca, Impostor, Más rápido) se guarda sola desde el panel.
**Limpiar partidas de prueba:** en el panel, dentro de «🏆 Ver ranking», cada partida tiene 🗑 para borrarla sola y abajo está «Limpiar ranking de esta noche» (borra todas las del evento; también salen del histórico). Los invitados no ven esos botones.
**Dónde se ve:** detrás del botón «🏆 Ver ranking» (en el panel y en la pantalla de juegos del invitado). Mientras hay una partida o se muestran sus resultados, el invitado no ve el ranking: la pantalla queda solo con el juego.
Las partidas con bots (modo prueba) no cuentan. Puntos: ganar 5, segundo 3, tercero 1 (Marca y Más rápido);
Bingo 5 al ganador; Impostor: 3 al impostor si gana, 1 a cada uno del grupo si lo descubren.
En la sección Juegos (panel e invitados) está «🏆 Resumen y ranking»: **Esta noche** (ranking y cada partida
con sus ganadores) e **Histórico** (todas las noches; cada invitado ve las noches donde estuvo invitado).
«Enviar resumen al grupo» arma el mensaje para WhatsApp.

## Acceso directo en el teléfono
En «Mis planes» (participantes y panel) aparece «Tenelo a un toque → Crear acceso directo». En Android abre el
aviso de instalar; en iPhone muestra los pasos (Compartir → Agregar a inicio). El ícono «Organizamos» abre
directo en el enlace privado de cada quien. En el panel, la primera vez desde el ícono se inicia sesión de nuevo.
La tarjeta se puede cerrar con la ✕ y no aparece cuando ya se abrió desde el ícono.

## Privacidad
`sno_bloqueos` y `sno_votos` no tienen ninguna regla de lectura: nadie los lee directamente, ni siquiera el
administrador. Cada participante recibe solo lo suyo y el administrador solo conteos (cuántos pueden cada día,
cuántos votos tiene cada fecha, quién respondió o votó, pero no qué marcó ni por cuál votó).

## Otro administrador
```sql
insert into public.sno_admins (user_id, nombre)
select id, 'Nombre' from auth.users where email = 'correo@ejemplo.com';
```
(La cuenta se crea primero en Supabase › Authentication › Users.)

## Poner la fecha directo («Ya tengo la fecha»)

Si la fecha ya está decidida no hace falta recoger disponibilidad ni votar:

- **Al crear el plan:** en «¿Cuándo podría ser?» tocá **«Ya tengo la fecha»**, elegí el día y la hora. El plan nace confirmado.
- **En un plan ya creado:** en la tarjeta **Fecha** aparece **«📅 ¿Ya tenés la fecha?» → Poner la fecha → Confirmar**. Sirve en cualquier momento (disponibilidad, votación abierta o cerrada) y con cualquier día, aunque esté fuera del período o de los días permitidos: el período se ajusta solo.
- **Cambiarla después:** en «Fecha confirmada» tocá **«Cambiar la fecha»**.

## Amigo secreto: lista de participantes

En **Amigo secreto → 📋 Lista de participantes** tocá **«Enviar lista al grupo»** (o «Copiar lista»). Sale la lista numerada de quiénes juegan, el monto, la fecha del intercambio y quiénes **no** juegan, para que el grupo confirme que no falta nadie antes de sortear.

## 🥔 Papa caliente

Tiene dos modos:

- **🏐 Con pelota (recomendado en persona):** se pasan una pelota u objeto de verdad en círculo. Tu teléfono y la TV muestran la categoría y hacen el tictac (cada vez más rápido). Cuando explota suena el ¡BOOM! y **vos tocás quién tenía la pelota**. Elegís quiénes juegan tocando sus nombres; no necesitan el celular en la mano. Botón «Otra categoría» si la que salió no convence.
- **📱 Con celulares:** la papa viaja de teléfono en teléfono (como se explica abajo).

1. En **Juegos** elegí **Papa caliente**, el modo, decí si hay TV, las vidas (1, 2, 3 o 5), la mecha (10–25 s, 15–45 s o 30–60 s) y si hay reto para el que explota. Tocá **«Prender la papa»** (mínimo 2 jugadores).
2. La papa cae en el teléfono de alguien al azar, con tictac y vibración. Tiene que decir en voz alta algo de la categoría (una fruta, un país…) y tocar a quién se la pasa. No se la puede devolver a quien se la dio. Si se tarda 8 s, la papa salta sola.
3. La mecha es secreta (ni el organizador la ve). Al que le explota pierde una vida y, si está activado, le sale un reto. Sin vidas, sale del juego. La siguiente ronda **no arranca sola**: cuando cumpla el reto, tocá «Iniciar la siguiente ronda» (o «Ver al ganador» si ya terminó).
4. El último en pie gana. Cuenta para el ranking (5, 3 y 1 puntos) si no hay bots.

**SQL:** para que se guarde en el ranking, ejecutá `supabase/migrations/20261217000000_juego_papa.sql` en Supabase.

## Amigo secreto: revisar que nadie se quede sin regalo

Después de sacar o agregar a alguien con el sorteo ya hecho, tocá **🔍 ¿Todos tienen quién les regale? → Revisar**. Confirma que cada participante le regala a alguien y que cada uno tiene quién le regale, **sin mostrar las parejas**. Si algo quedara suelto, aparece **«Arreglar sin volver a sortear»**: une los cabos con el mínimo de cambios y a quien le cambie el amigo le aparece «No ha visto» para avisarle.

**SQL:** ejecutá `supabase/migrations/20261218000000_amigo_revisar.sql` en Supabase.

## 🎭 Mimos y muecas

1. En **Juegos** elegí **Mimos y muecas** y cómo se arman los equipos:
   - **🎲 Al azar:** se reparten parejo. Si son impares, el que sobra es **juez de todos** (no juega). Si son pares, cada equipo tiene un **juez** que también juega.
   - **✋ Los elijo yo:** tocá cada nombre para pasarlo por 🔴 Rojo → 🔵 Azul → ⚖️ Juez. Los equipos deben quedar iguales; sin juez neutral, elegís el juez de cada equipo.
   - Antes de sortear ves cuántos quedan: por ejemplo «10 jugadores → 🔴 5 y 🔵 5 · un juez en cada equipo» o «9 jugadores → 🔴 4 y 🔵 4 · 1 juez de todos».
   - Al tocar **Sortear equipos** aparece **«¡Equipos listos!»** en todos los teléfonos y la TV, con los integrantes completos de cada equipo y los jueces (⚖️). Si no te gusta, tocá **Volver a sortear**; cuando estén todos, **¡A jugar! Primer turno**.
2. Los turnos se alternan: uno del Rojo, uno del Azul, hasta pasar todos. Son 3 rondas: **4 fáciles**, **2 fáciles + 2 difíciles** y **4 difíciles** (fácil = 1 punto, difícil = 2).
3. Al que le toca, toca **«¡Empezar mi turno!»** y ve una palabra a la vez. Tiene **10 segundos** por palabra: si su equipo la adivina, toca **«¡La adivinaron!»**; si no, se pierde.
4. **Solo el actor y el juez del otro equipo** (o el juez neutral) ven las palabras. Los demás ven cartas boca abajo que se destapan cuando aciertan (también en la TV).
5. Al final del turno el juez revisa cada palabra (✓ Vale / ✗ No) y confirma. Al terminar las 3 rondas gana el equipo con más puntos.

**SQL:** para el ranking, ejecutá `supabase/migrations/20261219000000_juego_mimica.sql` en Supabase.

## 🧠 Trivia de menos a más

1. En **Juegos** elegí **Trivia de menos a más**, la categoría (Todo mezclado, Cultura general, Ciencias, Matemáticas, Arte, Películas, Deportes, Música, Geografía, El Salvador o Adivinanzas), la cantidad (9, 15 o 21) y el tiempo por pregunta (15, 20 o 30 s).
2. Las preguntas van en 3 niveles, un tercio cada uno: **🟢 Fácil**, **🟡 Medio** y **🔴 Difícil** (difíciles pero no complicadas). Antes de cada nivel sale el aviso «Nivel 2 · Medio».
3. Todos ven la misma pregunta con 4 opciones. Cada acierto suma 1. Gana quien acierta más; si empatan, el que tardó menos en sus aciertos.
5. **Sacar a alguien:** tocá su nombre en la lista de jugadores (antes de empezar, o durante la partida en ⚙️ Controles → 👥 Jugadores). Se borran sus aciertos, su teléfono dice «El organizador te sacó de este juego» y no vuelve a entrar aunque recargue. Para devolverlo, tocá «volver a meter».
4. La partida va solita: cada pregunta se cierra cuando todos responden o se acaba el tiempo, y a los 6 s sigue la otra. En ⚙️ podés cerrar la pregunta o pasar a la siguiente.

**SQL:** para el ranking, ejecutá `supabase/migrations/20261225000000_juego_trivia.sql` en Supabase.

## Juegos: el organizador también juega
1. En 🎮 Juegos elegí el juego, ajustalo y en «¿Vos también jugás?» elegí «Sí, juego como …» (se recuerda).
2. Tocá empezar. Tu teléfono queda **igual que el de los invitados** (pantalla limpia). No hace falta abrir tu enlace de invitado.
3. Los controles del anfitrión (pausar, pasar turno, terminar, voz) quedan en **⚙️ Controles**, arriba a la derecha. Al terminar sale «Ir al panel para otra partida».
4. **No cierres esa página**: el juego corre en tu teléfono.
- Juegos que necesitan al anfitrión: en el **Bingo** debajo del cartón tenés «🎱 Cantar número» y «Automático». En **Bachillerato Stop** vos puntuás y pasás de categoría desde tu misma pantalla. En **Mimos y muecas** el actor empieza su turno y el juez confirma; si no responden, en ⚙️ está «Empezar el turno de …» / «Seguir». En **Papa caliente con pelota** tu teléfono es la pantalla de todos (vos jugás con la pelota). Marca, Impostor, Más rápido y Trivia avanzan solos.

## TV: pantalla de bienvenida
- Cuando no hay un juego en curso, la TV muestra **«Bienvenidos a {nombre de la fiesta}»** con la **foto del evento** de fondo (la misma que se subió al evento; si no hay foto, un degradado).
- Abajo dice cuál es el próximo juego y quién ya está en la sala. Al empezar un juego, la TV cambia sola al juego; al volver a «Nueva partida», regresa la bienvenida.
- No hay que reconectar la tele: el nombre le llega desde el panel (🎮 Juegos) por la misma conexión de los juegos. Si el panel no está abierto, dice «Bienvenidos · ¡A la fiesta!».
- **Conectar la tele a una fiesta:** en 🎮 Juegos, la tarjeta **📺 Bienvenida en la TV** tiene «Conectar TV», «Abrir aquí» y «Copiar enlace TV» (no hace falta abrir un juego). Si la tele ya estaba en otra fiesta, en la tele se toca **«🔄 Cambiar de fiesta»** (arriba): vuelve a mostrar el código de 4 números.
- **Fotos del álbum en la TV:** si el evento tiene álbum, la bienvenida va pasando las fotos (8 s cada una, la foto completa con fondo difuminado y «📸 Candy»). Cuando alguien sube una foto, sale de una vez con «📸 ¡Foto nueva!» (la tele revisa cada 15 s). Requiere ejecutar una vez `supabase/migrations/20261222000000_tv_album.sql` (también hace que la tele sepa el nombre de la fiesta aunque el panel esté cerrado).
