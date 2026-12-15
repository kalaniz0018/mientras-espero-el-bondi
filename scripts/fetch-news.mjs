// scripts/fetch-news.mjs
// Trae los titulares de los medios de `news-sources.mjs` y escribe un news.json
// que la app lee como un archivo más del sitio.
//
// Por qué así: el navegador no puede pedir RSS de otros sitios (CORS). En vez de
// un servidor, GitHub Actions corre este script cada ~15 minutos y publica el
// resultado junto con la app en GitHub Pages. Gratis y sin cuentas nuevas.
//
// Uso:
//   node scripts/fetch-news.mjs [salida.json] [--report]
//   (por defecto escribe public/news.json, para probar en local con `npm run dev`)

import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { XMLParser } from "fast-xml-parser";
import { SOURCES } from "./news-sources.mjs";

const args = process.argv.slice(2);
const REPORT = args.includes("--report");
const OUT = args.find((a) => !a.startsWith("--")) ?? "public/news.json";

const PER_SOURCE = 6; // titulares por medio
const MAX_AGE_DAYS = { news: 3, stream: 10 }; // descartar lo muy viejo
const MIN_OK_SOURCES = 3; // si responden menos, algo anda mal: no publicar
const TIMEOUT_MS = 15_000;
const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 mientras-espero-el-bondi";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  htmlEntities: true,
  trimValues: true,
});

async function getText(url) {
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
const toIso = (s) => {
  if (!s) return null;
  const d = new Date(text(s));
  return isNaN(d.getTime()) ? null : d.toISOString();
};

/** Convierte RSS 2.0 / RDF / Atom en una lista simple de { title, url, publishedAt } */
function parseFeed(xml) {
  const doc = parser.parse(xml);
  const rssItems = doc?.rss?.channel?.item ?? doc?.["rdf:RDF"]?.item;
  if (rssItems) {
    return arr(rssItems).map((it) => ({
      title: clean(text(it.title)),
      url: text(it.link) || text(it.guid),
      publishedAt: toIso(it.pubDate ?? it["dc:date"] ?? it.published),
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
        .slice(0, PER_SOURCE);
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
    items.map((it) => ({ ...it, source: src.name, sourceId: src.id, kind }))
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

const out = {
  generatedAt: new Date().toISOString(),
  sources: results.map((r) => ({ id: r.src.id, name: r.src.name, kind: r.kind, ok: r.ok })),
  items,
};
await mkdir(dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify(out));
console.log(`Escribí ${OUT}`);
