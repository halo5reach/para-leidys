/* ============================================================
   CONFIGURACIÓN DE LA SORPRESA  ✦  (solo edita este archivo)
   ============================================================

   COLOR FAVORITO: un nombre en español o un código:
     "rosado", "rojo", "vinotinto", "morado", "lila", "lavanda", "azul",
     "celeste", "turquesa", "verde", "menta", "amarillo", "dorado",
     "naranja", "coral", "durazno", "negro", "blanco", "fucsia"... o "#ff6fa5"

   FLOR FAVORITA (cambia la forma de los pétalos y del centro):
     "rosa", "tulipan", "girasol", "margarita", "lirio", "orquidea",
     "cerezo", "lavanda", "peonia", "gerbera", "hortensia", "clavel"

   Para probar sin editar:  index.html?color=azul&flor=girasol
   ============================================================ */

window.CUMPLE = {
  nombre: "Leidys",
  de: "",                        // tu nombre para la firma (o déjalo vacío)

  colorFavorito: "morado",
  florFavorita: "tulipan",

  petalosConFoto: 6,             // cuántas fotos se le piden (entre 3 y 8)
  velas: 5,

  // ---------- Textos (tono: nos estamos conociendo) ----------
  intro: [
    "Hola, *Leidys* ✦",
    "Hace poco que nos conocemos…",
    "…pero me enteré de que hoy es un día *importante.*",
    "Así que preparé algo para ti.",
  ],
  pedirAyuda: "Solo que no puedo terminarlo sin tu ayuda.",

  textoFlor: "Esta flor está incompleta. Le faltan pétalos, y cada pétalo tiene que ser *un momento tuyo.*",
  ayudaFlor: "Toca un pétalo vacío o elige varias fotos a la vez",

  florLista: [
    "Mira lo que se forma con tus momentos.",
    "Puedes girarla con el dedo y tocar un pétalo.",
  ],

  constelacion: [
    "Dicen que cada persona tiene su estrella…",
    "…pero hay personas que tienen *una constelación entera.*",
  ],

  pastel: "Ahora sí: cierra los ojos, pide un deseo…",
  soplar: "…y sopla las velas",

  final: "¡Feliz cumpleaños!",
  carta: [
    "No te conozco hace mucho, pero lo poco que conozco me ha caído muy bien.",
    "Ojalá este nuevo año te traiga cosas bonitas, planes que salgan mejor de lo esperado y muchas razones para sonreír así como en tus fotos.",
    "Disfruta tu día al máximo. ✦",
  ],

  // Música opcional: pon un mp3 en /musica y escribe "musica/cancion.mp3".
  // Si está vacío suena una cajita musical generada por la página.
  musica: "",
};
