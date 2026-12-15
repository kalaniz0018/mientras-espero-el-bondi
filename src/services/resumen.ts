// src/services/resumen.ts
// Qué historias entran en "Tu resumen de hoy" y en qué orden.
//
// Criterios (ninguno decide solo):
//  - Actualidad: lo más reciente pesa más.
//  - Relevancia: cuántos medios la cubren cuenta, pero con techo (5 medios ya es
//    el máximo), así que una noticia muy repetida no tapa todo lo demás.
//  - Tema: lo de "estilo de vida" casi nunca entra al resumen.
//  - Preferencias: solo el tema elegido y los medios que activaste.
//  - Diversidad: cada historia del mismo tema o del mismo medio que ya entró
//    le resta puntos a la siguiente.
// Y una regla fija: la cantidad es un MÁXIMO. Si no hay suficientes
// historias que valgan la pena, el resumen es más corto. Nunca se rellena.
import type { Story, TopicId } from "./noticias";
import type { StoryStatus } from "../hooks/useVisitas";

export const TOPIC_LABEL: Record<TopicId, string> = {
  economia: "Economía",
  politica: "Política",
  deportes: "Deportes",
  espectaculos: "Espectáculos",
  mundo: "Mundo",
  sociedad: "Sociedad",
  policiales: "Policiales",
  tecnologia: "Tecnología",
  estilo: "Estilo de vida",
  otros: "Varios",
};

/** Máximo de historias al tocar "Empezar". Es un tope: nunca se rellena. */
export const RESUMEN_MAX = 7;

const TOPIC_WEIGHT: Record<TopicId, number> = {
  politica: 1,
  economia: 1,
  mundo: 0.9,
  deportes: 0.85,
  sociedad: 0.8,
  espectaculos: 0.75,
  policiales: 0.7,
  tecnologia: 0.7,
  otros: 0.55,
  estilo: 0.2,
};

const HOUR = 3_600_000;
/** Por debajo de este puntaje, una historia no entra al resumen. */
export const MIN_SCORE = 0.3;
/** Para la vista rápida somos un poco más generosos. */
export const MIN_SCORE_LIST = 0.22;
/** Más viejo que esto, no es "de hoy". */
const MAX_AGE_HOURS = 24;

export function sourcesCount(s: Story): number {
  return new Set(s.items.map((i) => i.sourceId)).size;
}

/** Puntaje de 0 a 1. `now` en milisegundos. */
export function scoreStory(s: Story, now: number): number {
  const last = s.lastAt ? Date.parse(s.lastAt) : NaN;
  const ageH = isNaN(last) ? 12 : Math.max(0, (now - last) / HOUR);
  if (ageH > MAX_AGE_HOURS) return 0;
  const n = sourcesCount(s);
  // Una sola fuente y de hace más de 12 horas: ya pasó.
  if (n === 1 && ageH > 12) return 0;
  const recency = Math.exp(-ageH / 8);
  const coverage = Math.min(1, Math.log2(1 + n) / Math.log2(6));
  return TOPIC_WEIGHT[s.topic] * (0.45 * recency + 0.55 * coverage);
}

export type Ranked = { story: Story; score: number; status: StoryStatus };

/** Historias que valen la pena, de más a menos importante (para la vista rápida). */
export function rankStories(
  stories: Story[],
  topics: TopicId[],
  statusOf: (s: Story) => StoryStatus,
  now: number
): Ranked[] {
  return stories
    .filter((s) => topics.length === 0 || topics.includes(s.topic))
    .map((story) => ({ story, score: scoreStory(story, now), status: statusOf(story) }))
    .filter((r) => r.score >= MIN_SCORE_LIST)
    .sort((a, b) => b.score - a.score);
}

/**
 * Arma el resumen: hasta `max` historias, cuidando que haya variedad de temas y medios.
 * Las que ya viste (y no cambiaron) no entran: para eso ya estás al día.
 */
export function pickResumen(ranked: Ranked[], max: number): Ranked[] {
  const pool = ranked.filter((r) => r.status !== "vista" && r.score >= MIN_SCORE);
  const picked: Ranked[] = [];
  const perTopic = new Map<TopicId, number>();
  const perSource = new Map<string, number>();

  while (picked.length < max && pool.length > 0) {
    let bestIdx = -1;
    let best = 0;
    pool.forEach((r, idx) => {
      const t = perTopic.get(r.story.topic) ?? 0;
      // Si la cubre un solo medio, cuidamos no repetir siempre el mismo.
      const solo = sourcesCount(r.story) === 1 ? (perSource.get(r.story.items[0].sourceId) ?? 0) : 0;
      const adj = r.score * Math.pow(0.75, t) * Math.pow(0.6, solo);
      if (adj > best) {
        best = adj;
        bestIdx = idx;
      }
    });
    if (bestIdx < 0) break; // la lista ya solo tiene historias que valen la pena: no se rellena
    const [r] = pool.splice(bestIdx, 1);
    picked.push(r);
    perTopic.set(r.story.topic, (perTopic.get(r.story.topic) ?? 0) + 1);
    if (sourcesCount(r.story) === 1) {
      const id = r.story.items[0].sourceId;
      perSource.set(id, (perSource.get(id) ?? 0) + 1);
    }
  }
  return picked;
}

/** "La Nación, Clarín y 3 más" */
export function coverageText(s: Story, shown = 2): string {
  const names = [...new Set(s.items.map((i) => i.source))];
  if (names.length === 1) return names[0];
  if (names.length <= shown + 1) return names.slice(0, -1).join(", ") + " y " + names[names.length - 1];
  return `${names.slice(0, shown).join(", ")} y ${names.length - shown} más`;
}

/** "hace 5 min", "hoy 14:20", "ayer 22:10" */
export function cuando(iso: string | null, now = Date.now()): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (isNaN(t)) return null;
  const min = Math.round((now - t) / 60_000);
  if (min < 1) return "recién";
  if (min < 60) return `hace ${min} min`;
  const d = new Date(t);
  const hoy = new Date(now);
  const hora = d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
  if (d.toDateString() === hoy.toDateString()) return `hoy ${hora}`;
  const ayer = new Date(hoy);
  ayer.setDate(hoy.getDate() - 1);
  if (d.toDateString() === ayer.toDateString()) return `ayer ${hora}`;
  return `${d.toLocaleDateString("es-AR", { day: "numeric", month: "short" })} ${hora}`;
}

/** Saca de cada historia los medios que ocultaste. Si no queda ninguno, la historia se va. */
export function filtrarFuentes(stories: Story[], hidden: string[]): Story[] {
  if (hidden.length === 0) return stories;
  const out: Story[] = [];
  for (const s of stories) {
    const items = s.items.filter((i) => !hidden.includes(i.sourceId));
    if (items.length === 0) continue;
    if (items.length === s.items.length) {
      out.push(s);
      continue;
    }
    const dates = items.map((i) => i.publishedAt).filter((d): d is string => !!d).sort();
    // Si el titular principal era de un medio oculto, usamos el de otro medio.
    const title = items.some((i) => i.title === s.title) ? s.title : items[0].title;
    out.push({ ...s, items, title, firstAt: dates[0] ?? null, lastAt: dates[dates.length - 1] ?? null });
  }
  return out;
}
