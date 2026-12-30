// scripts/fetch-news.mjs
// Trae los titulares de los medios de `news-sources.mjs` y escribe un news.json
// que la app lee como un archivo más del sitio.
//
// Por qué así: el navegador no puede pedir RSS de otros sitios (CORS). En vez de
// un servidor, GitHub Actions corre este script cada ~15 minutos y publica el
// resultado junto con la app en GitHub Pages. Gratis y sin cuentas nuevas.
//
// Uso:
//   node scripts/fetch-news.mjs [salida.json] [--report] [--previo=URL]
//   (por defecto escribe public/news.json, para probar en local con `npm run dev`)

import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { XMLParser } from "fast-xml-parser";
import { SOURCES } from "./news-sources.mjs";
import { buildResumen } from "./agrupar.mjs";

const args = process.argv.slice(2);
const REPORT = args.includes("--report");
const OUT = args.find((a) => !a.startsWith("--")) ?? "public/news.json";
const PREVIO = args.find((a) => a.startsWith("--previo="))?.slice("--previo=".length);

// Titulares por medio. Para "Tu resumen de hoy" hacen falta varios por medio
// (para poder agrupar la misma noticia contada por distintos medios).
const PER_SOURCE = { news: 25, stream: 6 };
// Descartar lo muy viejo. Los canales de streaming no vencen: si no hay nada nuevo, queda lo último.
const MAX_AGE_DAYS = { news: 2, stream: Infinity };
const DIAS_VIDEOS_DE_MEDIOS = 10;
const REINTENTOS_YOUTUBE = 3; // YouTube devuelve errores sueltos que se van al volver a pedir
const MIN_OK_SOURCES = 3; // si responden menos, algo anda mal: no publicar
const TIMEOUT_MS = 15_000;
// Nos presentamos con nombre propio (no como un navegador): somos un lector de RSS
// que lee cada feed una vez cada ~15 minutos. Ver docs/derechos-feeds.md.
const UA = "mientras-espero-el-bondi/1.0 (lector RSS; +https://github.com/kalaniz0018/mientras-espero-el-bondi)";

async function getText(url) {
  const intentos = url.includes("youtube.com/") ? REINTENTOS_YOUTUBE : 1;
  for (let i = 1; ; i++) {
    try {
      return await pedirTexto(url);
    } catch (err) {
      if (i >= intentos) throw err;
      await new Promise((listo) => setTimeout(listo, i * 2000));
    }
  }
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  htmlEntities: true,
  trimValues: true,
});

async function pedirTexto(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, "Accept-Language": "es-AR,es;q=0.9", Accept: "*/*" },
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return await res.text();
}

const arr = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const text = (x) => {
  if (x == null) return "";
  if (typeof x === "object") return String(x["#text"] ?? "");
  return String(x);
};
const clean = (s) =>
  s
    .replace(/<[^>]+>/g, " ")
    .replace(/&(nbsp|#160);/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
const categoriesOf = (x) =>
  [...new Set(arr(x).map((c) => clean(text(c))).filter((c) => c && c.length <= 40))].slice(0, 4);
const toIso = (s) => {
  if (!s) return null;
  const d = new Date(text(s));
  return isNaN(d.getTime()) ? null : d.toISOString();
};

const RESUMEN_MIN = 40;
const RESUMEN_MAX = 280;

/** El resumen corto que escribió el medio. Nunca la nota completa: se corta en RESUMEN_MAX. */
function resumenDe(crudo, title) {
  const s = clean(clean(text(crudo)))
    .replace(/\s*(La entrada|El artículo|The post)\s.*\s(apareció primero en|se publicó primero en|appeared first on)\s.*$/i, "")
    .replace(/\s*\[?(Leer más|Seguir leyendo|Ver más)\]?\s*(\.{3}|…|»)?\s*$/i, "")
    .replace(/\s*\[(\.{3}|…)\]\s*$/, "…")
    .trim();
  if (s.length < RESUMEN_MIN || s.toLowerCase() === title.toLowerCase()) return undefined;
  if (s.length <= RESUMEN_MAX) return s;
  const corte = s.slice(0, RESUMEN_MAX);
  // Mejor terminar en una oración entera; si no hay, en una palabra entera.
  const punto = corte.lastIndexOf(". ");
  if (punto >= RESUMEN_MAX / 2) return corte.slice(0, punto + 1);
  return `${corte.slice(0, corte.lastIndexOf(" ")).replace(/[,;:.]$/, "")}…`;
}

/** Convierte RSS 2.0 / RDF / Atom en una lista simple de { title, url, publishedAt, resumen } */
function parseFeed(xml) {
  const doc = parser.parse(xml);
  const rssItems = doc?.rss?.channel?.item ?? doc?.["rdf:RDF"]?.item;
  if (rssItems) {
    return arr(rssItems).map((it) => ({
      title: clean(text(it.title)),
      url: text(it.link) || text(it.guid),
      publishedAt: toIso(it.pubDate ?? it["dc:date"] ?? it.published),
      resumen: resumenDe(it.description, clean(text(it.title))),
      // Secciones que declara el propio medio (ej. "Economía"). Solo sirven para
      // ubicar la noticia en un tema; no se muestran.
      categories: categoriesOf(it.category ?? it["dc:subject"]),
    }));
  }
  const entries = doc?.feed?.entry;
  if (doc?.feed) {
    return arr(entries).map((e) => {
      const links = arr(e.link);
      const alt = links.find((l) => !l["@_rel"] || l["@_rel"] === "alternate") ?? links[0];
      return {
        title: clean(text(e.title)),
        url: alt?.["@_href"] ?? text(alt),
        publishedAt: toIso(e.published ?? e.updated),
        resumen: resumenDe(e.summary, clean(text(e.title))),
        categories: categoriesOf(arr(e.category).map((c) => c?.["@_term"] ?? c)),
      };
    });
  }
  throw new Error("no parece un feed RSS/Atom");
}

/** Busca en una página HTML el RSS que anuncia con <link rel="alternate"> */
async function discoverFeed(site) {
  const html = await getText(site);
  const links = html.match(/<link[^>]+>/gi) ?? [];
  for (const tag of links) {
    if (/application\/(rss|atom)\+xml/i.test(tag)) {
      const href = tag.match(/href=["']([^"']+)["']/i)?.[1];
      if (href) return new URL(href.replace(/&amp;/g, "&"), site).toString();
    }
  }
  throw new Error("la portada no anuncia RSS");
}

/** De @usuario de YouTube al feed del canal */
async function youtubeFeed(handle) {
  const html = await getText(`https://www.youtube.com/${handle}`);
  const id =
    html.match(/"externalId":"(UC[\w-]{22})"/)?.[1] ??
    html.match(/channel_id=(UC[\w-]{22})/)?.[1] ??
    html.match(/"channelId":"(UC[\w-]{22})"/)?.[1];
  if (!id) throw new Error("no encontré el canal");
  const title = html.match(/<meta property="og:title" content="([^"]*)"/)?.[1];
  return { url: `https://www.youtube.com/feeds/videos.xml?channel_id=${id}`, channelTitle: title };
}

async function loadSource(src) {
  const tries = [];
  const attempts = [];

  for (const f of src.feeds ?? []) attempts.push(async () => ({ url: f }));
  if (src.channelId)
    attempts.push(async () => ({
      url: `https://www.youtube.com/feeds/videos.xml?channel_id=${src.channelId}`,
    }));
  if (src.site) attempts.push(async () => ({ url: await discoverFeed(src.site) }));
  for (const h of src.youtube ?? []) attempts.push(() => youtubeFeed(h));

  for (const attempt of attempts) {
    let info;
    try {
      info = await attempt();
      const kind = info.url.includes("youtube.com/") ? "stream" : "news";
      const items = parseFeed(await getText(info.url));
      const maxAge = Date.now() - MAX_AGE_DAYS[kind] * 86_400_000;
      const fresh = items
        .filter((it) => it.title && /^https?:\/\//.test(it.url))
        .filter((it) => !it.url.includes("/shorts/")) // los Shorts de YouTube no suman
        .filter((it) => !src.exclude || !src.exclude.test(it.url))
        .filter((it) => !it.publishedAt || Date.parse(it.publishedAt) >= maxAge)
        .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))
        .slice(0, PER_SOURCE[kind]);
      if (fresh.length === 0) throw new Error(`feed sin titulares recientes (${items.length} en total)`);
      return { ok: true, kind, feedUrl: info.url, channelTitle: info.channelTitle, items: fresh, tries };
    } catch (err) {
      tries.push(`${info?.url ?? "?"} → ${err.message}`);
    }
  }
  return { ok: false, kind: src.youtube && !src.feeds ? "stream" : "news", items: [], tries };
}

const results = await Promise.all(SOURCES.map(async (s) => ({ src: s, ...(await loadSource(s)) })));

const items = results
  .flatMap(({ src, kind, items }) =>
    items.map((it) => ({
      ...it,
      resumen: src.sinResumen || kind === "stream" ? undefined : it.resumen,
      source: src.name,
      sourceId: src.id,
      kind,
    }))
  )
  .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));

const okCount = results.filter((r) => r.ok).length;

if (REPORT) {
  for (const r of results) {
    const newest = r.items[0]?.publishedAt ?? "-";
    console.log(
      `${r.ok ? "OK  " : "FALLA"} ${r.src.name.padEnd(20)} ${String(r.items.length).padStart(2)} titulares, último ${newest}` +
        (r.ok ? `\n      feed: ${r.feedUrl}${r.channelTitle ? `  (canal: ${r.channelTitle})` : ""}` : "") +
        (r.tries.length ? `\n      intentos fallidos:\n        ${r.tries.join("\n        ")}` : "")
    );
    if (r.ok) console.log(`      ej: ${r.items[0].title}`);
  }
}
console.log(`Medios con datos: ${okCount}/${results.length} · titulares: ${items.length}`);

if (okCount < MIN_OK_SOURCES) {
  console.error(`Respondieron menos de ${MIN_OK_SOURCES} medios: no escribo ${OUT}.`);
  process.exit(1);
}

const { stories, watch } = buildResumen(items);

// Si un canal no respondió (YouTube a veces falla), se conservan sus últimos videos publicados.
if (PREVIO) {
  try {
    const previo = JSON.parse(await getText(PREVIO));
    const caidas = new Set(results.filter((r) => !r.ok).map((r) => r.src.id));
    const canales = new Set(results.filter((r) => r.kind === "stream").map((r) => r.src.id));
    const limite = Date.now() - DIAS_VIDEOS_DE_MEDIOS * 86_400_000;
    const guardados = (previo.watch ?? []).filter(
      (v) => caidas.has(v.sourceId) && (canales.has(v.sourceId) || Date.parse(v.publishedAt) >= limite)
    );
    watch.push(...guardados);
    if (guardados.length) console.log(`Para ver: ${guardados.length} videos de la publicación anterior`);
  } catch (err) {
    console.error(`Sin publicación anterior: ${err.message}`);
  }
}
console.log(`Historias: ${stories.length} (${stories.filter((s) => s.items.length > 1).length} con más de un medio, ${stories.filter((s) => s.items.some((i) => i.resumen)).length} con resumen) · para ver: ${watch.length}`);
for (const r of results.filter((r) => r.ok && r.kind === "news")) {
  const con = r.items.filter((i) => i.resumen).length;
  console.log(`  resumen ${r.src.name}: ${r.src.sinResumen ? "no se usa" : `${con}/${r.items.length}`}`);
}

if (REPORT) {
  // Para revisar a ojo que el agrupado no mezcle hechos distintos.
  console.log("\n--- Historias con más de un medio ---");
  for (const s of stories.filter((s) => s.items.length > 1)) {
    console.log(`\n[${s.topic}] ${s.title}`);
    for (const it of s.items) console.log(`   · ${it.source}: ${it.title}`);
  }
  const porTema = {};
  for (const s of stories) porTema[s.topic] = (porTema[s.topic] ?? 0) + 1;
  console.log("\nHistorias por tema:", JSON.stringify(porTema));
}

const out = {
  version: 2,
  generatedAt: new Date().toISOString(),
  sources: results.map((r) => ({ id: r.src.id, name: r.src.name, kind: r.kind, ok: r.ok })),
  stories,
  watch,
};
await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(out));
console.log(`Escribí ${OUT}`);
