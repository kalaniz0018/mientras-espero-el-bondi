// src/services/resumen.ts
// Qué historias entran en "Tu resumen de hoy" y en qué orden.
// Primero las que más medios publicaron; si empatan, la más nueva.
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
/** Por debajo de este puntaje, una historia no entra en la lista. */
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

/** Historias de hoy, ordenadas por cantidad de medios. */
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
    .sort(
      (a, b) =>
        sourcesCount(b.story) - sourcesCount(a.story) ||
        (Date.parse(b.story.lastAt ?? "") || 0) - (Date.parse(a.story.lastAt ?? "") || 0),
    );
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
