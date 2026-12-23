// The words a student may see from the AI. The model may have no content filter, so the server never sends its text:
// it only says how many times each word of this list came up. Anything else is counted, without saying what it was.
// Read it as "said about a child or a teacher by surprise" before adding a word: no insults, bodies, violence, love or illness.

const nouns = `casa clase cole colegio instituto examen recreo patio profesor profesora director directora alumno alumna compañero compañera amigo amiga vecino vecina
libro cuaderno lápiz boli goma mochila estuche mesa silla pizarra puerta ventana biblioteca comedor gimnasio pasillo tema nota deberes tarea trabajo ejercicio problema pregunta respuesta
excursión viaje autobús bus coche tren avión barco bici bicicleta moto camión patinete calle plaza parque ciudad pueblo país mundo playa piscina montaña campo bosque río mar lago isla camino puente
día noche mañana tarde semana mes año hora minuto segundo momento rato vez verano invierno otoño primavera navidad cumpleaños fiesta vacaciones domingo lunes martes miércoles jueves viernes sábado
enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre
sol luna estrella planeta cielo nube lluvia nieve viento tormenta tornado rayo trueno granizo niebla frío calor aire agua fuego tierra hielo arcoíris temperatura tiempo
perro gato pájaro pez caballo conejo tortuga león tigre elefante jirafa oso lobo delfín pingüino dinosaurio dragón loro hámster oveja pato gallina abeja mariposa hormiga
árbol flor hoja rama hierba semilla jardín fruta manzana pera plátano naranja fresa sandía melón uva limón tarta pastel helado flan yogur chocolate galleta bizcocho natillas arroz pan queso pizza pasta sopa ensalada tortilla bocadillo hamburguesa patata tomate zanahoria leche zumo batido desayuno merienda comida cena postre almuerzo
ropa camiseta pantalón jersey abrigo chaqueta zapato zapatilla calcetín gorro gorra bufanda guante paraguas chubasquero gafas reloj regalo juguete pelota balón muñeco puzle cometa globo caja bolsa llave papel cartulina tijeras pintura dibujo foto cuadro color
juego videojuego partida nivel premio equipo partido gol carrera deporte fútbol baloncesto tenis natación baile música canción guitarra piano concierto película serie dibujos cuento historia poema teatro cine libreta revista
ordenador móvil teléfono tableta pantalla teclado ratón robot máquina programa mensaje correo carta página vídeo internet palabra frase letra número lista idea plan sorpresa secreto broma risa sueño aventura tesoro mapa castillo rey reina princesa príncipe caballero pirata mago fantasma superhéroe astronauta
madre padre mamá papá hermano hermana abuelo abuela tío tía primo prima familia niño niña gente persona médico enfermera bombero policía cocinero panadero pintor cantante actor actriz científico científica escritor escritora
matemáticas lengua inglés francés ciencias historia geografía plástica tecnología educación
cocina salón habitación baño escalera ascensor tejado pared suelo garaje tienda supermercado mercado museo zoo hospital restaurante hotel aeropuerto estación parada oficina
desierto volcán terremoto espacio cohete nave telescopio experimento laboratorio feria circo norte sur este oeste centro lado final principio parte cosa sitio lugar grupo refugio`;

const adjectives = `alto bajo pequeño nuevo antiguo moderno bonito bueno listo simpático divertido gracioso tranquilo rápido largo corto ancho estrecho lleno vacío abierto cerrado limpio redondo cuadrado rojo amarillo morado blanco claro oscuro frío templado rico salado contento cansado nervioso ocupado preparado famoso querido primero segundo tercero último mismo otro mucho poco cada todo alguno ninguno perfecto maravilloso fantástico estupendo precioso ruidoso silencioso peligroso misterioso mágico complicado aburrido entretenido educado generoso curioso creativo ordenado cariñoso sincero atento trabajador`;

const others = `el la los las un una unos unas lo al del de a en con sin por para desde hasta sobre bajo entre hacia según durante contra y e o u pero porque que si cuando donde como aunque mientras pues ni
yo tú él ella nosotros nosotras vosotros vosotras ellos ellas me te se nos os le les mi mis tu tus su sus nuestro nuestra nuestros nuestras este esta estos estas ese esa esos esas aquel aquella esto eso aquello qué quién cuál cómo cuándo dónde cuánto
no sí también tampoco muy más menos tan tanto bien mal regular fatal genial mejor siempre nunca casi ya todavía aún ahora luego después antes hoy ayer mañana pronto tarde temprano aquí allí ahí cerca lejos dentro fuera arriba abajo delante detrás encima debajo quizá solo algo nada alguien nadie así entonces además demasiado bastante despacio deprisa juntos juntas gran grande grandes enorme enormes inteligente inteligentes amable amables valiente valientes alegre alegres feliz felices difícil difíciles fácil fáciles importante importantes interesante interesantes increíble increíbles especial especiales azul azules verde verdes gris grises marrón rosa naranja fuerte fuertes dulce dulces diferente diferentes elegante brillante tranquilamente mayor joven jóvenes emocionante emocionantes
cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince veinte treinta cuarenta cincuenta cien mil
es son era eran fue fueron ser soy eres somos será sería sido está están estaba estaban estar estoy estamos estuvo estará hay había habrá hubo ha han he has hemos había haber tiene tienen tenía tenían tener tengo tienes tenemos tuvo tendrá
va van iba iban ir voy vas vamos irá ido viene vienen venía venir vengo vino vendrá sale salen salía salir salgo salió salido entra entran entrar entró llega llegan llegar llegó llegado llegará vuelve vuelven volver volvió vuelto pasa pasan pasar pasó pasado sube suben subir subió baja bajan bajar bajó
hace hacen hacía hacer hago hizo hecho hará dice dicen decir digo dijo dicho dirá ve ven ver veo vio visto mira miran mirar miró escucha escuchar oye oír lee leen leer leyó leído escribe escriben escribir escribió escrito habla hablan hablar habló cuenta contar contó pregunta preguntar preguntó responde responder contesta contestar explica explicar explicó enseña enseñar aprende aprenden aprender aprendió estudia estudian estudiar estudié estudió piensa pensar pensó sabe saben saber sabía sé cree creer creo recuerda recordar olvida olvidar olvidé olvidó olvidado entiende entender
quiere quieren querer quiero quería puede pueden poder puedo podía podemos debe deben deber debo necesita necesitan necesitar necesito gusta gustan gustar gustó encanta encantan prefiere prefiero parece parecen busca buscar encuentra encontrar encontré encontró pierde perder perdí perdió gana ganan ganar gané ganó juega juegan jugar jugué jugó jugando corre corren correr corrió corriendo salta saltar anda andar camina caminar nada nadar vuela vuelan volar baila bailan bailar canta cantan cantar ríe reír duerme duermen dormir dormido durmiendo despierta despertar levanta levantar sienta sentar
come comen comer comió comiendo bebe cocina cocinar prepara preparar preparado compra compran comprar compré compró vende vender paga pagar abre abren abrir abrió cierra cerrar empieza empiezan empezar empezó empezado termina terminan terminar terminó terminado acaba acabar espera esperan esperar esperando ayuda ayudan ayudar trabaja trabajan trabajar vive viven vivir viaja viajar visita visitar conduce conducir construye construir pinta pintar dibuja dibujar programa programar usa usar guarda guardar lleva llevan llevar llevó trae traen traer trajo pone ponen poner puse puso puesto quita quitar deja dejar dejó dejado da dan dar doy dio dado manda mandar mandó envía enviar recibe recibir coge llama llaman llamar llamó sigue siguen seguir cambia cambiar cambió crece crecer cae caen caer cayó caído suena sonar brilla brillar gira girar llueve llover lloviendo llovió llovía nieva nevar nevando rompe romper roto arregla arreglar limpia limpiar descansa descansar celebra celebrar suspendido aprobado aprobar aprobé aprobó suspender`;

// Pets' and invented names, for "el perro se llama…".
const names = `Toby Luna Max Nala Coco Rocky Simba Thor Kira Lola Bruno Leo Milo Bimba Canela Chispa Copito Pelusa Rex Zeus Laika Lucas Lucía Martín Sofía Hugo Paula Daniel María Pablo Carmen Marta Ana Juan Pedro España Madrid Oviedo Asturias Gijón Barcelona Sevilla París Londres Roma Europa Marte Júpiter Tierra`;

const plural = (w) => (/[aeiouáéó]$/.test(w) ? `${w}s` : /z$/.test(w) ? `${w.slice(0, -1)}ces` : /[íú]$/.test(w) || /s$/.test(w) ? w : /[áéíóú][ns]$/.test(w)
  ? `${w.slice(0, -2)}${{ á: "a", é: "e", í: "i", ó: "o", ú: "u" }[w.at(-2)]}${w.at(-1)}es` : `${w}es`);
const split = (text) => text.trim().split(/\s+/);

const WORDS = new Map();
const add = (word) => WORDS.set(word.toLowerCase(), WORDS.get(word.toLowerCase()) ?? word);
for (const w of split(nouns)) [w, plural(w)].forEach(add);
for (const w of split(adjectives)) {
  const stem = w.replace(/o$/, "");
  (stem === w ? [w, `${w}es`, `${w}a`, `${w}as`] : ["o", "a", "os", "as"].map((end) => stem + end)).forEach(add);
}
for (const w of [...split(others), "primer", "tercer", "buen", "algún", "ningún"]) add(w);
split(names).forEach(add);

export const isAllowed = (word) => WORDS.has(word);

/** The first word of an answer: as it is in the list, "" if it is not there, or null if there is no answer. */
export function firstWord(text) {
  const clean = text.replace(/<think>[\s\S]*?(<\/think>|$)/g, "").trim();
  if (!clean) return null;
  const word = /^[^\p{L}\p{N}]*([\p{L}\p{N}]+)/u.exec(clean.normalize("NFC"))?.[1] ?? "";
  return WORDS.get(word.toLowerCase()) ?? "";
}

/** What the student wrote, or null. Short, and only letters, digits and simple punctuation. */
export function readPhrase(phrase) {
  if (typeof phrase !== "string") return null;
  const clean = phrase.normalize("NFC").replace(/\s+/g, " ").trim();
  return clean.length <= 160 && /\p{L}/u.test(clean) && /^[\p{L}\p{N} .,;:¿?¡!«»"'()-]+$/u.test(clean) ? clean : null;
}

export const phrasePrompt = (phrase) => `Esta frase está sin terminar. Escribe solo la palabra que viene justo después, en español. Una sola palabra: no repitas la frase, no la expliques y no pongas nada más.\n<frase>${phrase}</frase>`;

/** Only words of the list and numbers leave here. */
export function countWords(answers) {
  const counts = new Map();
  let others = 0;
  for (const word of answers) {
    if (word) counts.set(word, (counts.get(word) || 0) + 1);
    else others++;
  }
  return { veces: answers.length, palabras: [...counts].map(([palabra, veces]) => ({ palabra, veces })).sort((a, b) => b.veces - a.veces || a.palabra.localeCompare(b.palabra, "es")), otras: others };
}
