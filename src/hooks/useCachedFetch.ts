// src/hooks/useCachedFetch.ts
// Trae datos de una API pública con un caché corto en localStorage.
// - Si hay datos frescos en caché, no llama a la red.
// - Si la red falla pero hay datos viejos en caché, los muestra igual y avisa.
import { useCallback, useEffect, useState } from "react";

type CacheEntry<T> = { savedAt: number; data: T };

export type CachedFetchState<T> = {
  data: T | null;
  loading: boolean;
  /** true si el último intento de actualizar falló (puede haber datos viejos en `data`) */
  failed: boolean;
  /** cuándo se obtuvieron los datos que se están mostrando */
  savedAt: number | null;
  retry: () => void;
};

const PREFIX = "meeb:cache:";

function readCache<T>(key: string): CacheEntry<T> | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as CacheEntry<T>) : null;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, data: T) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ savedAt: Date.now(), data }));
  } catch {
    // localStorage lleno o bloqueado: seguimos sin caché
  }
}

export function useCachedFetch<T>(
  key: string,
  ttlMs: number,
  fetcher: (signal: AbortSignal) => Promise<T>
): CachedFetchState<T> {
  const [entry, setEntry] = useState<CacheEntry<T> | null>(() => readCache<T>(key));
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    const cached = readCache<T>(key);
    const isFresh = cached && Date.now() - cached.savedAt < ttlMs;
    if (isFresh && attempt === 0) {
      setEntry(cached);
      return;
    }

    const ctrl = new AbortController();
    setLoading(true);
    fetcher(ctrl.signal)
      .then((data) => {
        writeCache(key, data);
        setEntry({ savedAt: Date.now(), data });
        setFailed(false);
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        console.warn(`[${key}] no se pudo actualizar`, err);
        setFailed(true);
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });

    return () => ctrl.abort();
    // `fetcher` se define a nivel de módulo, no hace falta en deps
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ttlMs, attempt]);

  // Refresco automático al vencer el caché (si la pestaña queda abierta)
  useEffect(() => {
    const id = window.setInterval(() => {
      const cached = readCache<T>(key);
      if (!cached || Date.now() - cached.savedAt >= ttlMs) retry();
    }, Math.max(60_000, ttlMs));
    return () => window.clearInterval(id);
  }, [key, ttlMs, retry]);

  return {
    data: entry?.data ?? null,
    loading,
    failed,
    savedAt: entry?.savedAt ?? null,
    retry,
  };
}

/** Pide un JSON y falla si la respuesta no es 2xx. */
export async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${url}`);
  return (await res.json()) as T;
}
