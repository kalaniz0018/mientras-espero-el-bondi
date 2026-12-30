// src/hooks/useVisitas.ts
// "Desde tu última visita": qué historias ya viste, cuáles son nuevas y cuáles
// tienen novedades. Todo queda en este navegador (localStorage), sin cuentas.
//
// Importante: abrir la app NO marca nada como visto. Una historia queda vista
// solo cuando la viste en el modo historias, la abriste en la vista rápida
// o tocaste el enlace a un medio.
import { useCallback, useState } from "react";
import type { Story, TopicId } from "../services/noticias";

export type StoryStatus = "nueva" | "vista" | "actualizada";

type Stored = {
  v: 1;
  /** dirección de cada nota vista → cuándo la viste (ms) */
  seen: Record<string, number>;
  lastVisit: number | null;
  /** temas que recorriste hasta el final: lo que llegue después es nuevo */
  terminados?: TopicId[];
};

const KEY = "meeb:noticias:visto";
const KEEP_MS = 4 * 24 * 3_600_000; // olvidamos lo visto hace más de 4 días

function read(): Stored {
  try {
    const raw = localStorage.getItem(KEY);
    const s = raw ? (JSON.parse(raw) as Stored) : null;
    if (s && s.v === 1 && s.seen) return s;
  } catch {
    // dato roto: empezamos de cero
  }
  return { v: 1, seen: {}, lastVisit: null };
}

function write(s: Stored) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // sin espacio o bloqueado: seguimos sin guardar
  }
}

// La visita anterior se lee una sola vez por carga de la página.
let previousVisit: number | null | undefined;
function registerVisit(): number | null {
  if (previousVisit !== undefined) return previousVisit;
  const s = read();
  previousVisit = s.lastVisit;
  const now = Date.now();
  // De paso, limpiamos lo muy viejo.
  for (const [url, at] of Object.entries(s.seen)) if (now - at > KEEP_MS) delete s.seen[url];
  write({ ...s, lastVisit: now });
  return previousVisit;
}

export function statusFrom(seen: Record<string, number>, story: Story): StoryStatus {
  let seenAt = 0;
  for (const it of story.items) seenAt = Math.max(seenAt, seen[it.url] ?? 0);
  if (seenAt === 0) return "nueva";
  const hayNovedad = story.items.some((it) => {
    if (seen[it.url]) return false;
    const t = it.publishedAt ? Date.parse(it.publishedAt) : NaN;
    return isNaN(t) || t > seenAt;
  });
  return hayNovedad ? "actualizada" : "vista";
}

export function useVisitas() {
  const [lastVisit] = useState(registerVisit);
  const [seen, setSeen] = useState<Record<string, number>>(() => read().seen);

  const markSeen = useCallback((story: Story) => {
    const s = read();
    const now = Date.now();
    for (const it of story.items) s.seen[it.url] = now;
    write(s);
    setSeen({ ...s.seen });
  }, []);

  const [terminados, setTerminados] = useState<TopicId[]>(() => read().terminados ?? []);
  const terminar = useCallback((tema: TopicId) => {
    const s = read();
    const nuevos = [...new Set([...(s.terminados ?? []), tema])];
    write({ ...s, terminados: nuevos });
    setTerminados(nuevos);
  }, []);

  const statusOf = useCallback((story: Story) => statusFrom(seen, story), [seen]);

  return {
    /** cuándo fue la visita anterior (null si es la primera) */
    lastVisit,
    /** false la primera vez: no tiene sentido marcar todo como "nueva" */
    hasHistory: Object.keys(seen).length > 0,
    statusOf,
    markSeen,
    terminados,
    terminar,
  };
}
