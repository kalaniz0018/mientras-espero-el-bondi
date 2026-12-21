// scripts/news-sources.mjs
// Lista de medios para el widget de Noticias.
// En pantalla solo se muestra `name`. No hay etiquetas políticas a propósito:
// la idea es tener variedad de medios, no clasificarlos.
//
// - `feeds`: direcciones RSS/Atom a probar, en orden.
// - `site`: si ningún feed responde, se busca el RSS anunciado en la portada.
// - `exclude`: descarta titulares cuya dirección coincida (ej. secciones de otros países).
// - `channelId` / `youtube`: para canales de streaming, el id o @usuario del canal
//   de YouTube (YouTube publica un feed por canal con los últimos videos).
//
// Probados en dic 2026 y descartados por no tener feed usable: La Prensa,
// Tiempo Argentino, Prensa Obrera, Marcha, Notas y Radio con Vos.

export const SOURCES = [
  // --- Diarios y portales ---
  {
    id: "lanacion",
    name: "La Nación",
    feeds: [
      "https://www.lanacion.com.ar/arc/outboundfeeds/rss/?outputType=xml",
    ],
    site: "https://www.lanacion.com.ar",
  },
  {
    id: "infobae",
    name: "Infobae",
    feeds: ["https://www.infobae.com/arc/outboundfeeds/rss/?outputType=xml"],
    site: "https://www.infobae.com",
    exclude:
      /infobae\.com\/(america|mexico|colombia|peru|venezuela|espana|estados-unidos|centroamerica|chile|uruguay|paraguay|bolivia|ecuador)\//i,
  },
  {
    id: "clarin",
    name: "Clarín",
    feeds: ["https://www.clarin.com/rss/lo-ultimo/"],
    site: "https://www.clarin.com",
  },
  {
    id: "tn",
    name: "TN",
    feeds: ["https://tn.com.ar/arc/outboundfeeds/rss/?outputType=xml"],
    site: "https://tn.com.ar",
  },
  {
    id: "ambito",
    name: "Ámbito",
    feeds: [
      "https://www.ambito.com/rss/pages/home.xml",
      "https://www.ambito.com/rss/pages/ultimas-noticias.xml",
    ],
    site: "https://www.ambito.com",
  },
  {
    id: "cronista",
    name: "El Cronista",
    feeds: ["https://www.cronista.com/arc/outboundfeeds/rss/?outputType=xml"],
    site: "https://www.cronista.com",
  },
  {
    id: "derechadiario",
    name: "Derecha Diario",
    feeds: [
      "https://derechadiario.com.ar/rss",
      "https://derechadiario.com.ar/feed",
    ],
    site: "https://derechadiario.com.ar",
  },
  {
    id: "pagina12",
    name: "Página/12",
    feeds: [
      "https://www.pagina12.com.ar/arc/outboundfeeds/rss/portada/?outputType=xml",
    ],
    site: "https://www.pagina12.com.ar",
  },
  {
    id: "eldestape",
    name: "El Destape",
    feeds: ["https://www.eldestapeweb.com/adjuntos/177/rss/home.xml"],
    site: "https://www.eldestapeweb.com",
  },
  {
    id: "c5n",
    name: "C5N",
    feeds: [
      "https://www.c5n.com/rss/pages/home.xml",
      "https://www.c5n.com/rss/pages/ultimas-noticias.xml",
    ],
    youtube: ["@c5n", "@C5N"],
  },
  // En pausa (dic 2026): su robots.txt dice que prohíbe juntar contenido de forma
  // automática salvo para buscadores o con permiso escrito. Ver docs/derechos-feeds.md.
  // { id: "izquierdadiario", name: "La Izquierda Diario", feeds: ["https://www.laizquierdadiario.com/spip.php?page=backend"], site: "https://www.laizquierdadiario.com" },
  {
    id: "chequeado",
    name: "Chequeado",
    feeds: ["https://chequeado.com/feed/?post_type=nota"],
    site: "https://chequeado.com",
  },
  {
    id: "noticiasargentinas",
    name: "Noticias Argentinas",
    feeds: [
      "https://noticiasargentinas.com/rss",
      "https://noticiasargentinas.com/feed",
    ],
    site: "https://noticiasargentinas.com",
  },
  {
    id: "perfil",
    name: "Perfil",
    feeds: ["https://www.perfil.com/feed"],
    site: "https://www.perfil.com",
  },

  // --- Streaming y radio (canales de YouTube) ---
  {
    id: "neura",
    name: "Neura",
    channelId: "UC-40U87JsevMIMn7PMw4jPw",
    youtube: ["@NeuraMedia"],
  },
  {
    id: "gelatina",
    name: "Gelatina",
    channelId: "UCWSfXECGo1qK_H7SXRaUSMg",
    youtube: ["@somosgelatina", "@Gelatina"],
  },
  {
    id: "olga",
    name: "Olga",
    channelId: "UC7mJ2EDXFomeDIRFu5FtEbA",
    youtube: ["@olgaenvivo_"],
  },
  {
    id: "luzu",
    name: "Luzu TV",
    channelId: "UCTHaNTsP7hsVgBxARZTuajw",
    youtube: ["@LuzuTV", "@luzutv"],
  },
  {
    id: "blender",
    name: "Blender",
    channelId: "UC6pJGaMdx5Ter_8zYbLoRgA",
    youtube: ["@estoesblender", "@BlenderTV", "@blender.stream"],
  },
  {
    id: "vorterix",
    name: "Vorterix",
    channelId: "UCvCTWHCbBC0b9UIeLeNs8ug",
    youtube: ["@vorterix", "@VorterixOficial"],
  },
  {
    id: "carajo",
    name: "Carajo",
    channelId: "UC4mdhKZXjrKoq5aVG6juHEg",
    youtube: ["@CarajoStream", "@carajo", "@CarajoTV"],
  },
  {
    id: "azz",
    name: "AZZ",
    channelId: "UCgLBmUFPO8JtZ1nPIBQGMlQ",
    youtube: ["@azz.stream", "@AZZOficial", "@somosazz", "@azzenvivo"],
  },
  {
    id: "bondi",
    name: "Bondi",
    channelId: "UCYFH1ooxytwG5ICHbHJ1S6Q",
    youtube: ["@BondiLive", "@bondiliveok", "@bondi"],
  },
  {
    id: "urbanaplay",
    name: "Urbana Play",
    channelId: "UCC1kfsMJko54AqxtcFECt-A",
    youtube: ["@UrbanaPlayFM", "@urbanaplay"],
  },
  {
    id: "radioconvos",
    name: "Radio con Vos",
    channelId: "UCxDteokWBemJvLI_I0VUGdA",
    youtube: ["@radioconvos899"],
  },
  {
    id: "unpocoderuido",
    name: "Un Poco de Ruido",
    channelId: "UCg6kTB4vw1XYFBR4TtHaBuQ",
    youtube: ["@updr"],
  },
  {
    id: "lajuntada",
    name: "La Juntada de los Artistas",
    channelId: "UCsqe8NxFBVyypd7AKxScpwA",
    youtube: ["@lajuntada_delosartistas"],
  },
];
