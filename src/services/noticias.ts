// src/services/noticias.ts
// Titulares de varios medios argentinos, ya agrupados en "historias".
// El navegador no puede leer RSS de otros sitios (CORS), así que un GitHub Action
// (scripts/fetch-news.mjs + scripts/agrupar.mjs) junta los feeds cada ~15 min,
// arma las historias y publica `news.json` junto con la app. Acá solo lo leemos.
import { getJson } from "../hooks/useCachedFetch";

export type TopicId =
  | "economia"
  | "politica"
  | "deportes"
  | "espectaculos"
  | "mundo"
  | "sociedad"
  | "policiales"
  | "tecnologia"
  | "estilo"
  | "otros";

/** Un titular de un medio: nombre del medio, titular, enlace y, si lo manda, su resumen corto. */
export type Headline = {
  title: string;
  url: string;
  publishedAt: string | null; // ISO
  source: string; // nombre del medio
  sourceId: string;
  resumen?: string; // escrito por el medio; no todos lo mandan
};

/** La misma noticia contada por uno o varios medios */
export type Story = {
  id: string;
  topic: TopicId;
  title: string; // titular principal (el "de consenso" entre los medios)
  firstAt: string | null;
  lastAt: string | null;
  items: Headline[]; // a lo sumo uno por medio
};

export type NewsFeed = {
  version: 2;
  generatedAt: string; // ISO
  sources: { id: string; name: string; kind: "news" | "stream"; ok: boolean }[];
  stories: Story[];
  watch: Headline[]; // streaming y videos: sección "Para ver"
};

// Clave nueva: el formato cambió respecto de la versión anterior del widget.
export const NOTICIAS_CACHE_KEY = "resumen";
export const NOTICIAS_TTL_MS = 10 * 60_000; // 10 minutos

const LOCAL_URL = `${import.meta.env.BASE_URL}news.json`;
// La versión publicada (sirve para probar en local sin generar el archivo)
const PUBLISHED_URL = "https://kalaniz0018.github.io/mientras-espero-el-bondi/news.json";

const isFeed = (x: unknown): x is NewsFeed =>
  !!x && Array.isArray((x as NewsFeed).stories) && Array.isArray((x as NewsFeed).watch);

export async function fetchNoticias(signal: AbortSignal): Promise<NewsFeed> {
  let feed: unknown;
  try {
    feed = await getJson<unknown>(LOCAL_URL, signal);
  } catch (err) {
    if (!import.meta.env.DEV || signal.aborted) throw err;
    feed = await getJson<unknown>(PUBLISHED_URL, signal);
  }
  if (!isFeed(feed)) throw new Error("news.json con formato inesperado");
  return feed;
}
