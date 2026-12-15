// src/components/ParaVer/ParaVer.tsx
// "Para ver": lo último de los canales de streaming, en tarjetas que se deslizan
// de costado. Cada tarjeta abre el video en el canal original. Sin miniaturas,
// sin reproducir nada acá: solo canal, título y hace cuánto.
import React, { useMemo, useState } from "react";
import { Card } from "../UI/Card";
import { DataNotice, Loading } from "../UI/DataNotice";
import { ChipScroller } from "../UI/ChipScroller";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import { useFuentes } from "../../hooks/useFuentes";
import { NOTICIAS_CACHE_KEY, NOTICIAS_TTL_MS, fetchNoticias, type Headline } from "../../services/noticias";
import { cuando } from "../../services/resumen";

const FIRST = 5;
const STEP = 5;

/** Primero el video más nuevo de cada canal, después el segundo de cada uno, y así. */
function mezclarPorCanal(items: Headline[]): Headline[] {
  const porCanal = new Map<string, Headline[]>();
  const byDate = (a: Headline, b: Headline) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "");
  for (const h of [...items].sort(byDate)) {
    porCanal.set(h.sourceId, [...(porCanal.get(h.sourceId) ?? []), h]);
  }
  const listas = [...porCanal.values()];
  const out: Headline[] = [];
  for (let ronda = 0; listas.some((l) => l.length > ronda); ronda++) {
    out.push(...listas.map((l) => l[ronda]).filter(Boolean).sort(byDate));
  }
  return out;
}

export const ParaVer: React.FC<{ className?: string }> = ({ className = "" }) => {
  const remote = useCachedFetch(NOTICIAS_CACHE_KEY, NOTICIAS_TTL_MS, fetchNoticias);
  const { hidden } = useFuentes();
  const [shown, setShown] = useState(FIRST);

  const videos = useMemo(
    () => mezclarPorCanal((remote.data?.watch ?? []).filter((h) => !hidden.includes(h.sourceId))),
    [remote.data, hidden]
  );
  const visibles = videos.slice(0, shown);
  const quedan = videos.length - visibles.length;

  return (
    <div className={className}>
      <Card title="Para ver" icon="📺">
        {remote.failed && (
          <DataNotice showingCached={!!remote.data} savedAt={remote.savedAt} onRetry={remote.retry} />
        )}
        {!remote.data && !remote.failed && <Loading />}
        {remote.data && videos.length === 0 && (
          <p className="py-4 text-sm text-gray-400">
            {remote.data.watch.length > 0
              ? "Desactivaste todos los canales. Podés elegirlos en Configuración."
              : "No hay videos nuevos por ahora."}
          </p>
        )}
        {videos.length > 0 && (
          <>
            <p className="text-xs text-gray-400">Lo último de los canales de streaming</p>
            <ChipScroller label="Videos" className="mt-3" step={250}>
              {visibles.map((h) => (
                <a
                  key={h.url}
                  href={h.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  draggable={false}
                  className="relative flex min-h-[8.5rem] w-56 shrink-0 snap-start flex-col rounded-xl border border-gray-700/60 bg-gray-900/50 p-3 hover:border-gray-500"
                >
                  <span className="text-xs font-semibold text-emerald-300">{h.source}</span>
                  <span className="mt-1 line-clamp-3 text-sm leading-snug text-gray-100 break-words">{h.title}</span>
                  <span className="mt-auto pt-2 text-xs text-gray-400">
                    {cuando(h.publishedAt) ?? ""} <span aria-hidden>↗</span>
                    <span className="sr-only">(abre el video en otra pestaña)</span>
                  </span>
                </a>
              ))}
              {quedan > 0 && (
                <button
                  type="button"
                  onClick={() => setShown((n) => n + STEP)}
                  className="flex w-28 shrink-0 snap-start items-center justify-center rounded-xl border border-dashed border-gray-600 text-sm font-semibold text-emerald-400 hover:bg-white/5"
                >
                  Ver {Math.min(STEP, quedan)} más
                </button>
              )}
            </ChipScroller>
          </>
        )}
      </Card>
    </div>
  );
};
