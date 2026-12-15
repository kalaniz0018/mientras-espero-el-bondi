// src/hooks/useTemas.ts
// Qué temas de noticias ver, en qué orden, y cuál miraste por última vez.
// Todo en este navegador (localStorage), sin cuentas.
import { useCallback, useEffect, useState } from "react";
import type { TopicId } from "../services/noticias";

/** Temas que se pueden elegir, en su orden por defecto */
export const ALL_TOPICS: TopicId[] = [
  "economia",
  "politica",
  "deportes",
  "espectaculos",
  "mundo",
  "sociedad",
  "policiales",
  "tecnologia",
];

type Stored = { order: TopicId[]; hidden: TopicId[]; last: TopicId | null };

const KEY = "meeb:noticias:temas";
const EVENT = "meeb:temas";

function read(): Stored {
  let s: Partial<Stored> = {};
  try {
    s = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    // dato roto: valores por defecto
  }
  const valid = (t: unknown): t is TopicId => ALL_TOPICS.includes(t as TopicId);
  const order = (Array.isArray(s.order) ? s.order.filter(valid) : []).filter((t, i, a) => a.indexOf(t) === i);
  for (const t of ALL_TOPICS) if (!order.includes(t)) order.push(t); // temas nuevos, al final
  return {
    order,
    hidden: Array.isArray(s.hidden) ? s.hidden.filter(valid) : [],
    last: valid(s.last) ? s.last : null,
  };
}

function write(s: Stored) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // sin guardar, pero funciona en esta visita
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useTemas() {
  const [state, setState] = useState<Stored>(read);

  useEffect(() => {
    const sync = () => setState(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const update = useCallback((fn: (s: Stored) => Stored) => {
    const next = fn(read());
    write(next);
    setState(next);
  }, []);

  /** Los temas activos, en tu orden */
  const visibles = state.order.filter((t) => !state.hidden.includes(t));
  /** El tema que se muestra: el último que miraste; la primera vez, Economía (o el primero activo) */
  const actual: TopicId | null =
    state.last && visibles.includes(state.last)
      ? state.last
      : visibles.includes("economia")
        ? "economia"
        : (visibles[0] ?? null);

  return {
    order: state.order,
    visibles,
    actual,
    isShown: (t: TopicId) => !state.hidden.includes(t),
    elegir: (t: TopicId) => update((s) => ({ ...s, last: t })),
    mostrar: (t: TopicId, on: boolean) =>
      update((s) => ({ ...s, hidden: on ? s.hidden.filter((x) => x !== t) : [...new Set([...s.hidden, t])] })),
    mover: (t: TopicId, dir: -1 | 1) =>
      update((s) => {
        const order = [...s.order];
        const i = order.indexOf(t);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= order.length) return s;
        [order[i], order[j]] = [order[j], order[i]];
        return { ...s, order };
      }),
  };
}
