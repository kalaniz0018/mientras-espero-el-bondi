// src/services/noticias.ts
// Titulares de varios medios argentinos.
// El navegador no puede leer RSS de otros sitios (CORS), así que un GitHub Action
// (scripts/fetch-news.mjs) junta los feeds cada ~15 min y publica `news.json`
// junto con la app. Acá solo leemos ese archivo.
import { getJson } from "../hooks/useCachedFetch";

export type NewsItem = {
  title: string;
  url: string;
  publishedAt: string | null; // ISO
  source: string; // nombre del medio, lo único que se muestra
  sourceId: string;
  kind: "news" | "stream";
};

export type NewsFeed = {
  generatedAt: string; // ISO
  sources: { id: string; name: string; kind: "news" | "stream"; ok: boolean }[];
  items: NewsItem[];
};

export const NOTICIAS_CACHE_KEY = "noticias";
export const NOTICIAS_TTL_MS = 10 * 60_000; // 10 minutos

const LOCAL_URL = `${import.meta.env.BASE_URL}news.json`;
// La versión publicada (sirve para probar en local sin generar el archivo)
const PUBLISHED_URL = "https://kalaniz0018.github.io/mientras-espero-el-bondi/news.json";

export async function fetchNoticias(signal: AbortSignal): Promise<NewsFeed> {
  let feed: NewsFeed;
  try {
    feed = await getJson<NewsFeed>(LOCAL_URL, signal);
  } catch (err) {
    if (!import.meta.env.DEV || signal.aborted) throw err;
    feed = await getJson<NewsFeed>(PUBLISHED_URL, signal);
  }
  if (!feed || !Array.isArray(feed.items)) throw new Error("news.json con formato inesperado");
  return feed;
}

/**
 * Ordena para que haya variedad: primero el titular más nuevo de cada medio,
 * después el segundo de cada uno, y así. Así ningún medio tapa a los demás.
 */
export function mezclarPorMedio(items: NewsItem[]): NewsItem[] {
  const porMedio = new Map<string, NewsItem[]>();
  for (const it of items) {
    const lista = porMedio.get(it.sourceId) ?? [];
    lista.push(it);
    porMedio.set(it.sourceId, lista);
  }
  const byDate = (a: NewsItem, b: NewsItem) =>
    (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "");
  const listas = [...porMedio.values()].map((l) => l.sort(byDate));

  const out: NewsItem[] = [];
  for (let ronda = 0; listas.some((l) => l.length > ronda); ronda++) {
    out.push(...listas.map((l) => l[ronda]).filter(Boolean).sort(byDate));
  }
  return out;
}
