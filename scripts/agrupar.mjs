// scripts/agrupar.mjs
// Arma "historias" a partir de los titulares de todos los medios:
//  1. Ubica cada titular en un tema (Economía, Política, Deportes...).
//  2. Junta en una misma historia los titulares que hablan del mismo hecho.
//  3. Separa el streaming y los videos "EN VIVO" en la sección "Para ver".
//
// La regla de oro del agrupado es ser CONSERVADOR: ante la duda, dos historias
// separadas. Es preferible un duplicado de vez en cuando que mezclar dos hechos
// distintos en la misma tarjeta.
//
// Todo es texto simple: sin IA y sin servicios externos.

// ---------------------------------------------------------------------------
// Temas
// ---------------------------------------------------------------------------

/** Temas posibles. Los cuatro primeros son los que el usuario puede elegir. */
export const TOPICS = ["economia", "politica", "deportes", "espectaculos", "mundo", "sociedad", "policiales", "tecnologia", "estilo", "otros"];

// Secciones que aparecen en la dirección de la nota o en las categorías del feed.
const SECTION_RULES = [
  ["deportes", /\b(deportes?|futbol|ole|tenis|rugby|basquet|automovilismo|formula-?1|boxeo|polideportivo|seleccion|river|boca)\b/],
  ["espectaculos", /\b(espectaculos?|show|teleshow|famosos|entretenimiento|cine|series|musica|television|tv|gente|celebrities|cultura)\b/],
  ["economia", /\b(economia|finanzas|mercados?|negocios|dolar|campo|agro|empresas|inversiones|bolsa|real-estate|impuestos)\b/],
  ["politica", /\b(politica|el-pais|elecciones|gobierno|congreso|judiciales?|justicia)\b/],
  ["mundo", /\b(mundo|internacional(es)?|el-mundo|america|latinoamerica|eeuu|estados-unidos|europa)\b/],
  ["policiales", /\b(policiales|seguridad|crimen|policia)\b/],
  ["tecnologia", /\b(tecnologia|tecno|ciencia|innovacion|gaming)\b/],
  ["estilo", /\b(tendencias|estilo|lifestyle|recetas|horoscopo|bienestar|moda|belleza|turismo|viajes|mascotas|autos|decoracion|salud-y-bienestar|gastronomia|lugares|revista|ohlala|brandstudio|servicios)\b/],
  ["sociedad", /\b(sociedad|informacion-general|educacion|salud|ciudad|ciudades|clima|medio-ambiente|comunidad|conurbano|provincia)\b/],
];

// Palabras del titular, para cuando la dirección no dice la sección.
const KEYWORD_RULES = [
  ["deportes", /\b(river|boca|racing|independiente|san lorenzo|messi|seleccion|scaloni|gol(es)?|partido|torneo|clausura|apertura|libertadores|sudamericana|mundial|copa|dt|colapinto|formula 1|tenis|rugby|pumas|afa)\b/],
  ["economia", /\b(dolar|inflacion|riesgo pais|merval|bcra|banco central|tasas?|fmi|caputo|salarios?|jubilaciones|paritarias?|tarifas?|precios|exportaciones|importaciones|reservas|bonos|acciones|plazo fijo|indec|pbi|impuestos?)\b/],
  ["politica", /\b(milei|karina milei|kicillof|cristina|kirchner|macri|bullrich|senado|diputados|congreso|ley|veto|gobierno|ministro|ministra|gabinete|elecciones|peronismo|libertarios?|la libertad avanza|gobernador|intendente|casa rosada|corte suprema)\b/],
  ["mundo", /\b(trump|biden|putin|ucrania|rusia|israel|gaza|china|eeuu|estados unidos|papa|vaticano|venezuela|maduro|brasil|lula|chile|uruguay|g20|onu)\b/],
  ["espectaculos", /\b(pelicula|serie|netflix|actor|actriz|cantante|goya|oscar|grammy|gran hermano|mirtha|wanda|tini|show|recital|album|streaming)\b/],
  ["policiales", /\b(detenido|detuvieron|asesinato|crimen|homicidio|robo|asalto|policia|femicidio|narco)\b/],
  ["tecnologia", /\b(inteligencia artificial|ia|chatgpt|iphone|android|whatsapp|app|google|apple|ciberataque)\b/],
];

/** "Economía" → "economia" (sin tildes, minúsculas, solo letras y números) */
export function normalize(s) {
  return String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ%]+/g, " ")
    .trim();
}

function topicOf(item) {
  let path = "";
  try {
    path = new URL(item.url).pathname.toLowerCase();
  } catch {
    // dirección rara: seguimos con las categorías
  }
  // Primero la dirección (/economia/...), después las categorías del feed.
  const where = [path.replace(/[/_]+/g, " "), ...(item.categories ?? []).map((c) => normalize(c).replace(/ /g, "-"))];
  for (const w of where) {
    for (const [topic, re] of SECTION_RULES) if (re.test(w)) return topic;
  }
  const t = normalize(item.title);
  for (const [topic, re] of KEYWORD_RULES) if (re.test(t)) return topic;
  return "otros";
}

// ---------------------------------------------------------------------------
// "Para ver": streaming y videos en vivo
// ---------------------------------------------------------------------------

// Ojo: "Dólar hoy en vivo" en un diario es una nota que se actualiza, no un video.
// Por eso, en los diarios, solo cuenta como "para ver" si la dirección es de video.
const VIDEO_PATH_RE = /\/(video|videos|vivo|en-vivo|envivo|tv-en-vivo|play)(\/|$)/i;

export function isWatch(item) {
  if (item.kind === "stream" || /youtube\.com|youtu\.be/.test(item.url)) return true;
  try {
    return VIDEO_PATH_RE.test(new URL(item.url).pathname);
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Agrupado
// ---------------------------------------------------------------------------

// Palabras que no ayudan a saber de qué hecho se trata.
const STOP = new Set(
  `a al algo ante antes asi aun bajo cada casi como con contra cual cuales cuando de del desde donde dos durante el
  ella ellas ellos en entre era es esa ese eso esta este esto estos estas fue fueron ha han hasta hay la las le les lo
  los mas me mi muy no nos o otra otro otros para pero poco por porque que quien quienes se sea segun ser si sin sobre
  su sus tambien tan te tras tu un una uno unos unas y ya yo hoy ayer manana dijo dice dicen asegura aseguro afirmo
  revelo explico hablo cuanto cuantos cuanta todo todos toda todas nuevo nueva nuevos nuevas video videos fotos foto
  minuto vivo ultimo ultima ultimas ultimos momento ahora tiene tienen hace hacer puede pueden sera habia queda quedo
  vez veces anos ano dia dias mes meses semana horas hora tres cuatro cinco seis siete ocho nueve diez mil millones
  quien que cual mientras luego despues aca alla argentina argentino argentinos argentinas pais`.split(/\s+/)
);

function stem(w) {
  if (/^\d/.test(w)) return w;
  let s = w;
  if (s.length > 5 && s.endsWith("es")) s = s.slice(0, -2);
  else if (s.length > 4 && s.endsWith("s")) s = s.slice(0, -1);
  return s.length > 7 ? s.slice(0, 7) : s;
}

const WEEKDAYS = new Set(["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"]);

/** Números y días de la semana del titular: si dos titulares tienen y no coinciden, no son el mismo hecho */
function factsOf(title) {
  const nums = new Set();
  const days = new Set();
  for (const w of normalize(title).split(" ")) {
    if (/^\d+%?$/.test(w)) nums.add(w);
    if (WEEKDAYS.has(w)) days.add(w);
  }
  return { nums, days };
}

const disjoint = (a, b) => a.size > 0 && b.size > 0 && ![...a].some((x) => b.has(x));

function tokensOf(title) {
  const out = new Set();
  for (const w of normalize(title).split(" ")) {
    if (w.length < 3 && !/^\d{2,}%?$/.test(w)) continue;
    if (STOP.has(w)) continue;
    out.add(stem(w));
  }
  return out;
}

// Umbrales. Subirlos = agrupa menos (más conservador).
const LINK_MIN = 0.42; // parecido mínimo entre dos titulares para considerarlos el mismo hecho
const PAIR_FLOOR = 0.3; // dentro de una historia, ningún par puede parecerse menos que esto
const MIN_SHARED = 5; // palabras con contenido en común, como mínimo (con 4 se colaban hechos distintos)
const MAX_HOURS_APART = 30; // dos notas del mismo hecho no deberían estar tan separadas

/**
 * Recibe titulares (sin streaming) y devuelve historias.
 * Cada historia tiene a lo sumo un titular por medio.
 */
export function groupStories(items) {
  const n = items.length;
  const toks = items.map((it) => tokensOf(it.title));

  // Qué tan rara es cada palabra: las raras (nombres, lugares) pesan más.
  const df = new Map();
  for (const t of toks) for (const w of t) df.set(w, (df.get(w) ?? 0) + 1);
  const idf = (w) => Math.log(1 + n / (df.get(w) ?? 1));
  const weight = toks.map((t) => [...t].reduce((acc, w) => acc + idf(w), 0));
  const rare = (w) => (df.get(w) ?? 0) <= Math.max(4, n * 0.02);

  const facts = items.map((it) => factsOf(it.title));
  const time = items.map((it) => (it.publishedAt ? Date.parse(it.publishedAt) : NaN));

  const simCache = new Map();
  function sim(i, j) {
    if (i > j) [i, j] = [j, i];
    const key = i * n + j;
    if (simCache.has(key)) return simCache.get(key);
    let shared = 0;
    let sharedW = 0;
    let sharedRare = 0;
    for (const w of toks[i]) {
      if (toks[j].has(w)) {
        shared++;
        sharedW += idf(w);
        if (rare(w)) sharedRare++;
      }
    }
    let s = 0;
    // "ruta 2" vs "ruta 11", "lunes 15" vs "martes 16": hechos distintos.
    const conflict =
      disjoint(facts[i].nums, facts[j].nums) || disjoint(facts[i].days, facts[j].days);
    if (!conflict && shared >= MIN_SHARED && sharedRare >= 1) {
      s = (2 * sharedW) / (weight[i] + weight[j] || 1); // Dice ponderado
    }
    simCache.set(key, s);
    return s;
  }

  // Candidatos: pares de medios distintos, cercanos en el tiempo y parecidos.
  const edges = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (items[i].sourceId === items[j].sourceId) continue;
      if (!isNaN(time[i]) && !isNaN(time[j]) && Math.abs(time[i] - time[j]) > MAX_HOURS_APART * 3_600_000) continue;
      const s = sim(i, j);
      if (s >= LINK_MIN) edges.push([s, i, j]);
    }
  }
  edges.sort((a, b) => b[0] - a[0]);

  // Unir de a pares, de los más parecidos a los menos. Dos grupos solo se juntan si
  // TODOS sus titulares se parecen entre sí (y en promedio bastante): así un titular
  // "puente" no termina pegando dos hechos distintos.
  const groupOf = items.map((_, i) => i);
  const members = items.map((_, i) => [i]);
  for (const [, i, j] of edges) {
    const a = groupOf[i];
    const b = groupOf[j];
    if (a === b) continue;
    const A = members[a];
    const B = members[b];
    const sourcesA = new Set(A.map((k) => items[k].sourceId));
    if (B.some((k) => sourcesA.has(items[k].sourceId))) continue; // un titular por medio
    let total = 0;
    let ok = true;
    for (const x of A) {
      for (const y of B) {
        const s = sim(x, y);
        if (s < PAIR_FLOOR) {
          ok = false;
          break;
        }
        total += s;
      }
      if (!ok) break;
    }
    if (!ok || total / (A.length * B.length) < LINK_MIN) continue;
    for (const k of B) groupOf[k] = a;
    members[a] = A.concat(B);
    members[b] = [];
  }

  return members
    .filter((m) => m.length > 0)
    .map((m) => {
      const its = m.map((k) => items[k]).sort((x, y) => (x.publishedAt ?? "").localeCompare(y.publishedAt ?? ""));
      // Titular principal: el que más se parece al resto (el más "de consenso"),
      // no el de un medio elegido a mano.
      let lead = m[0];
      if (m.length > 2) {
        let best = -1;
        for (const x of m) {
          const s = m.reduce((acc, y) => acc + (x === y ? 0 : sim(x, y)), 0);
          if (s > best) {
            best = s;
            lead = x;
          }
        }
      } else if (m.length === 2) {
        // Con dos, el más corto suele ser el más directo.
        lead = items[m[0]].title.length <= items[m[1]].title.length ? m[0] : m[1];
      }
      // Tema: el que más se repite entre los titulares (sin contar "otros").
      const votes = new Map();
      for (const it of its) if (it.topic !== "otros") votes.set(it.topic, (votes.get(it.topic) ?? 0) + 1);
      const topic = [...votes.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? "otros";
      const dates = its.map((it) => it.publishedAt).filter(Boolean).sort();
      return {
        id: its[0].url, // la primera nota publicada identifica a la historia
        topic,
        title: items[lead].title,
        firstAt: dates[0] ?? null,
        lastAt: dates[dates.length - 1] ?? null,
        items: its.map(({ title, url, publishedAt, source, sourceId, resumen }) => ({ title, url, publishedAt, source, sourceId, resumen })),
      };
    })
    .sort((x, y) => (y.lastAt ?? "").localeCompare(x.lastAt ?? ""));
}

/**
 * Punto de entrada: de la lista plana de titulares a { stories, watch }.
 */
export function buildResumen(items) {
  const withTopic = items.map((it) => ({ ...it, topic: topicOf(it) }));
  const news = withTopic.filter((it) => !isWatch(it));
  const watch = withTopic
    .filter(isWatch)
    .map(({ title, url, publishedAt, source, sourceId }) => ({ title, url, publishedAt, source, sourceId }));
  return { stories: groupStories(news), watch };
}
