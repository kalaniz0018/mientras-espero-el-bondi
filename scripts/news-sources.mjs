// scripts/news-sources.mjs
// Lista de medios para el widget de Noticias.
// En pantalla solo se muestra `name`. No hay etiquetas políticas a propósito:
// la idea es tener variedad de medios, no clasificarlos.
//
// - `feeds`: direcciones RSS/Atom a probar, en orden.
// - `site`: si ningún feed responde, se busca el RSS anunciado en la portada.
// - `youtube`: para canales de streaming, el @usuario del canal de YouTube
//   (YouTube publica un feed por canal con los últimos videos).

export const SOURCES = [
  // --- Diarios y portales ---
  { id: "lanacion", name: "La Nación", feeds: ["https://www.lanacion.com.ar/arc/outboundfeeds/rss/?outputType=xml"], site: "https://www.lanacion.com.ar" },
  { id: "infobae", name: "Infobae", feeds: ["https://www.infobae.com/arc/outboundfeeds/rss/?outputType=xml", "https://www.infobae.com/feeds/rss/"], site: "https://www.infobae.com" },
  { id: "clarin", name: "Clarín", feeds: ["https://www.clarin.com/rss/lo-ultimo/", "https://www.clarin.com/rss/politica/"], site: "https://www.clarin.com" },
  { id: "tn", name: "TN", feeds: ["https://tn.com.ar/arc/outboundfeeds/rss/?outputType=xml", "https://tn.com.ar/rss.xml"], site: "https://tn.com.ar" },
  { id: "ambito", name: "Ámbito", feeds: ["https://www.ambito.com/rss/pages/home.xml", "https://www.ambito.com/rss/pages/ultimas-noticias.xml"], site: "https://www.ambito.com" },
  { id: "cronista", name: "El Cronista", feeds: ["https://www.cronista.com/arc/outboundfeeds/rss/?outputType=xml", "https://www.cronista.com/files/rss/news.xml"], site: "https://www.cronista.com" },
  { id: "laprensa", name: "La Prensa", feeds: ["https://www.laprensa.com.ar/rss/", "https://www.laprensa.com.ar/feed/"], site: "https://www.laprensa.com.ar" },
  { id: "derechadiario", name: "Derecha Diario", feeds: ["https://derechadiario.com.ar/rss", "https://derechadiario.com.ar/feed"], site: "https://derechadiario.com.ar" },
  { id: "pagina12", name: "Página/12", feeds: ["https://www.pagina12.com.ar/rss/portada", "https://www.pagina12.com.ar/arc/outboundfeeds/rss/portada/?outputType=xml"], site: "https://www.pagina12.com.ar" },
  { id: "eldestape", name: "El Destape", feeds: ["https://www.eldestapeweb.com/rss/feed.xml", "https://www.eldestapeweb.com/rss"], site: "https://www.eldestapeweb.com" },
  { id: "tiempoar", name: "Tiempo Argentino", feeds: ["https://www.tiempoar.com.ar/feed/"], site: "https://www.tiempoar.com.ar" },
  { id: "c5n", name: "C5N", feeds: ["https://www.c5n.com/rss/feed.xml", "https://www.c5n.com/rss"], site: "https://www.c5n.com" },
  { id: "izquierdadiario", name: "La Izquierda Diario", feeds: ["https://www.laizquierdadiario.com/spip.php?page=backend"], site: "https://www.laizquierdadiario.com" },
  { id: "prensaobrera", name: "Prensa Obrera", feeds: ["https://prensaobrera.com/feed", "https://prensaobrera.com/rss"], site: "https://prensaobrera.com" },
  { id: "marcha", name: "Marcha", feeds: ["https://www.marcha.org.ar/feed/"], site: "https://www.marcha.org.ar" },
  { id: "notas", name: "Notas", feeds: ["https://notasperiodismopopular.com.ar/feed/"], site: "https://notasperiodismopopular.com.ar" },
  { id: "chequeado", name: "Chequeado", feeds: ["https://chequeado.com/feed/"], site: "https://chequeado.com" },
  { id: "noticiasargentinas", name: "Noticias Argentinas", feeds: ["https://noticiasargentinas.com/rss", "https://noticiasargentinas.com/feed"], site: "https://noticiasargentinas.com" },
  { id: "perfil", name: "Perfil", feeds: ["https://www.perfil.com/feed"], site: "https://www.perfil.com" },

  // --- Streaming y radio (canales de YouTube) ---
  { id: "neura", name: "Neura", youtube: ["@NeuraMedia", "@neura", "@NeuraTV"], site: "https://www.neura.com.ar" },
  { id: "radioconvos", name: "Radio con Vos", youtube: ["@RadioConVos", "@radioconvos899"] },
  { id: "gelatina", name: "Gelatina", youtube: ["@somosgelatina", "@Gelatina"] },
  { id: "olga", name: "Olga", youtube: ["@olgaenvivo", "@Olga"] },
  { id: "luzu", name: "Luzu TV", youtube: ["@LuzuTV", "@luzutv"] },
  { id: "blender", name: "Blender", youtube: ["@estoesblender", "@BlenderTV", "@blender.stream"] },
  { id: "vorterix", name: "Vorterix", youtube: ["@vorterix", "@VorterixOficial"] },
  { id: "carajo", name: "Carajo", youtube: ["@CarajoStream", "@carajo", "@CarajoTV"] },
  { id: "azz", name: "AZZ", youtube: ["@AZZ", "@azzstream"] },
  { id: "urbanaplay", name: "Urbana Play", youtube: ["@UrbanaPlayFM", "@urbanaplay"] },
];
