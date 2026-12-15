// src/components/News/News.tsx
// Titulares de varios medios argentinos. Solo se muestra el nombre del medio.
import React, { useState } from "react";
import { Card } from "../UI/Card";
import { DataNotice, Loading } from "../UI/DataNotice";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import {
  NOTICIAS_CACHE_KEY,
  NOTICIAS_TTL_MS,
  fetchNoticias,
  mezclarPorMedio,
  type NewsItem,
} from "../../services/noticias";

type NewsProps = {
  className?: string;
  limit?: number; // cuántas mostrar de entrada (por defecto 6)
};

const MAX_EXPANDED = 30;

/** "hace 5 min", "hace 2 h", o la fecha si es de otro día */
function cuando(iso: string | null): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (isNaN(t)) return null;
  const min = Math.round((Date.now() - t) / 60_000);
  if (min < 1) return "recién";
  if (min < 60) return `hace ${min} min`;
  const d = new Date(t);
  const hoy = new Date();
  const hora = d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });
  if (d.toDateString() === hoy.toDateString()) return `hoy ${hora}`;
  const ayer = new Date(hoy);
  ayer.setDate(hoy.getDate() - 1);
  if (d.toDateString() === ayer.toDateString()) return `ayer ${hora}`;
  return `${d.toLocaleDateString("es-AR", { day: "numeric", month: "short" })} ${hora}`;
}

const NewsRow: React.FC<{ item: NewsItem }> = ({ item }) => {
  const time = cuando(item.publishedAt);
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <a
        href={item.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group block rounded-md px-2 hover:bg-white/5 focus:outline-none focus:ring-2 focus:ring-emerald-500/40 transition"
      >
        <p className="font-semibold leading-snug group-hover:underline break-words">{item.title}</p>
        <div className="mt-1 flex items-center gap-2 text-xs text-gray-400">
          <span className="inline-flex items-center rounded-full bg-gray-700/40 px-2 py-0.5 text-[11px] font-medium text-gray-100 dark:bg-gray-700/60">
            {item.source}
          </span>
          {time && (
            <>
              <span className="opacity-60">•</span>
              <time dateTime={item.publishedAt ?? undefined}>{time}</time>
            </>
          )}
        </div>
      </a>
    </li>
  );
};

export const News: React.FC<NewsProps> = ({ className = "", limit = 6 }) => {
  const remote = useCachedFetch(NOTICIAS_CACHE_KEY, NOTICIAS_TTL_MS, fetchNoticias);
  const [expanded, setExpanded] = useState(false);

  const all = remote.data ? mezclarPorMedio(remote.data.items) : [];
  const items = all.slice(0, expanded ? MAX_EXPANDED : limit);
  const medios = remote.data?.sources.filter((s) => s.ok).length ?? 0;

  const updated = remote.data?.generatedAt
    ? new Date(remote.data.generatedAt).toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    : null;

  return (
    <div className={className}>
      <Card title="Noticias" icon="📰">
        {remote.failed && (
          <DataNotice showingCached={!!remote.data} savedAt={remote.savedAt} onRetry={remote.retry} />
        )}
        {!remote.data && !remote.failed && <Loading />}

        {updated && (
          <div className="mb-2 text-xs text-gray-400">
            Actualizado {updated} · {medios} medios
          </div>
        )}

        {remote.data && items.length === 0 && (
          <div className="text-sm text-gray-400 py-6 px-2">No hay noticias para mostrar por ahora.</div>
        )}

        {items.length > 0 && (
          <ul className="divide-y divide-gray-200/10 dark:divide-gray-700/40">
            {items.map((item) => (
              <NewsRow key={item.url} item={item} />
            ))}
          </ul>
        )}

        {all.length > limit && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="mt-3 text-xs font-semibold text-emerald-500 hover:underline underline-offset-2"
          >
            {expanded ? "Ver menos" : "Ver más titulares"}
          </button>
        )}
      </Card>
    </div>
  );
};
