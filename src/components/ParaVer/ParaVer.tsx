import React, { useMemo, useRef, useState } from "react";
import { Card } from "../UI/Card";
import { ChipScroller } from "../UI/ChipScroller";
import { suave } from "../UI/suave";
import { DataNotice, Loading } from "../UI/DataNotice";
import { Panel } from "../UI/Panel";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import { useFuentes } from "../../hooks/useFuentes";
import {
  NOTICIAS_CACHE_KEY,
  NOTICIAS_TTL_MS,
  fetchNoticias,
  type Headline,
} from "../../services/noticias";
import { cuando } from "../../services/resumen";

const EN_CARD = 6;

function mezclarPorCanal(items: Headline[]): Headline[] {
  const porCanal = new Map<string, Headline[]>();
  const byDate = (a: Headline, b: Headline) =>
    (b.publishedAt ?? "").localeCompare(a.publishedAt ?? "");
  for (const h of [...items].sort(byDate)) {
    porCanal.set(h.sourceId, [...(porCanal.get(h.sourceId) ?? []), h]);
  }
  const listas = [...porCanal.values()];
  const out: Headline[] = [];
  for (let ronda = 0; listas.some((l) => l.length > ronda); ronda++) {
    out.push(
      ...listas
        .map((l) => l[ronda])
        .filter(Boolean)
        .sort(byDate),
    );
  }
  return out;
}

// "Ver todos": una pestaña por canal, ordenadas según quién publicó último.
// Los canales habilitados aparecen siempre, aunque todavía no se hayan podido leer sus videos.
function PorCanal({ videos, habilitados }: { videos: Headline[]; habilitados: { id: string; name: string }[] }) {
  const canales = [
    ...new Map([
      ...videos.map((h) => [h.sourceId, h.source] as const),
      ...habilitados.map((s) => [s.id, s.name] as const),
    ]),
  ];
  const [elegido, elegir] = useState(canales[0]?.[0]);
  const actual = canales.some(([id]) => id === elegido) ? elegido : canales[0]?.[0];
  const delCanal = videos
    .filter((h) => h.sourceId === actual)
    .sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""));

  return (
    <>
      <div className="sticky -top-1 z-10 bg-gray-800 py-2">
        <ChipScroller label="Canales" className="">
          {canales.map(([id, nombre]) => (
            <button
              key={id}
              type="button"
              aria-pressed={actual === id}
              onClick={() => elegir(id)}
              className="min-h-[44px] shrink-0 snap-start whitespace-nowrap rounded-full border border-gray-600 px-4 text-sm text-gray-300 transition aria-pressed:border-emerald-400 aria-pressed:bg-emerald-400/10 aria-pressed:text-emerald-200"
            >
              {nombre}
            </button>
          ))}
        </ChipScroller>
      </div>
    {delCanal.length === 0 && (
      <p className="px-1 py-4 text-sm text-gray-400">Todavía no pudimos traer los videos de este canal.</p>
    )}
    <ul className="divide-y divide-gray-700/40">
      {delCanal.map((h) => (
        <li key={h.url} className="flex items-center gap-3 px-1 py-3">
          <div className="min-w-0 flex-1">
            <span className="text-xs text-gray-400">
              <span className="font-semibold text-emerald-300">
                {h.source}
              </span>
              {cuando(h.publishedAt) ? ` · ${cuando(h.publishedAt)}` : ""}
            </span>
            <span className="mt-0.5 block text-sm leading-snug text-gray-100 break-words">
              {h.title}
            </span>
          </div>
          <a
            href={h.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ver "${h.title}" en ${h.source} (abre en otra pestaña)`}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 px-4 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/25"
          >
            Ver ▶
          </a>
        </li>
      ))}
    </ul>
    </>
  );
}

export const ParaVer: React.FC<{ className?: string }> = ({
  className = "",
}) => {
  const remote = useCachedFetch(
    NOTICIAS_CACHE_KEY,
    NOTICIAS_TTL_MS,
    fetchNoticias,
  );
  const { hidden } = useFuentes();
  const [panelOpen, setPanelOpen] = useState(false);

  const videos = useMemo(
    () =>
      mezclarPorCanal(
        (remote.data?.watch ?? []).filter((h) => !hidden.includes(h.sourceId)),
      ),
    [remote.data, hidden],
  );
  const visibles = videos.slice(0, EN_CARD);
  const habilitados = (remote.data?.sources ?? []).filter((s) => s.kind === "stream" && !hidden.includes(s.id));
  // También hay que poder entrar a los canales que todavía no tienen videos.
  const hayMas = videos.length > EN_CARD || habilitados.some((s) => !videos.some((v) => v.sourceId === s.id));
  const fila = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);
  const [alFinal, setAlFinal] = useState(false);

  const paso = () => {
    const primera = fila.current?.firstElementChild as HTMLElement | null;
    return primera ? primera.offsetWidth + 12 : 0;
  };

  const alDeslizar = () => {
    const el = fila.current;
    if (!el || !paso()) return;
    const fin = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    setAlFinal(fin);
    setActual(
      fin
        ? visibles.length - 1
        : Math.min(Math.round(el.scrollLeft / paso()), visibles.length - 1),
    );
  };

  const mover = (dir: 1 | -1) =>
    fila.current?.scrollBy({ left: dir * paso(), behavior: suave() });

  // Con todos los canales desactivados, la tarjeta no se muestra.
  const canales = remote.data?.sources.filter((s) => s.kind === "stream") ?? [];
  if (canales.length > 0 && canales.every((s) => hidden.includes(s.id))) return null;

  return (
    <div className={className}>
      <Card title="Streaming" icon="📺"
        accion={remote.data && <span className="text-xs text-gray-400">Actualizado {cuando(remote.data.generatedAt)}</span>}>
        {remote.failed && (
          <DataNotice
            showingCached={!!remote.data}
            savedAt={remote.savedAt}
            onRetry={remote.retry}
          />
        )}
        {!remote.data && !remote.failed && <Loading />}
        {remote.data && videos.length === 0 && (
          <p className="py-4 text-sm text-gray-400">
            No hay videos nuevos por ahora.
          </p>
        )}
        {videos.length > 0 && (
          <>
            <p className="text-xs text-gray-400">
              Lo último de los canales de streaming
            </p>
            <div className="relative mt-3">
              <div
                ref={fila}
                onScroll={alDeslizar}
                role="group"
                aria-label="Videos"
                className="relative -mx-1 flex snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto overscroll-x-contain px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {visibles.map((h) => (
                  <div
                    key={h.url}
                    className="relative flex w-[85%] shrink-0 snap-start snap-always flex-col rounded-xl border border-gray-700/60 bg-gray-900/50 p-3 sm:w-64"
                  >
                    <span className="text-xs text-gray-400">
                      <span className="font-semibold text-emerald-300">
                        {h.source}
                      </span>
                      {cuando(h.publishedAt)
                        ? ` · ${cuando(h.publishedAt)}`
                        : ""}
                    </span>
                    <span className="mb-3 mt-1 text-sm leading-snug text-gray-100 break-words">
                      {h.title}
                    </span>
                    <a
                      href={h.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      draggable={false}
                      aria-label={`Ver "${h.title}" en ${h.source} (abre en otra pestaña)`}
                      className="mt-auto inline-flex min-h-[44px] items-center justify-center self-start rounded-lg bg-emerald-500/15 px-5 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/25"
                    >
                      Ver ▶
                    </a>
                  </div>
                ))}
                {hayMas && (
                  <button
                    type="button"
                    onClick={() => setPanelOpen(true)}
                    aria-haspopup="dialog"
                    className="flex min-h-[44px] w-32 shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-gray-600 px-2 text-center text-sm font-semibold text-emerald-400 hover:bg-tinta/5"
                  >
                    <span>Ver todos</span>
                    <span className="text-xs font-normal text-gray-400">
                      {videos.length} videos
                    </span>
                  </button>
                )}
              </div>
              {actual > 0 && (
                <button
                  type="button"
                  aria-label="Ver anteriores"
                  onClick={() => mover(-1)}
                  className="absolute inset-y-0 left-0 hidden w-11 items-center justify-start bg-gradient-to-r from-gray-800 via-gray-800/90 to-transparent pl-0.5 text-lg text-gray-300 sm:flex"
                >
                  ‹
                </button>
              )}
              {!alFinal && (
                <button
                  type="button"
                  aria-label="Ver más"
                  onClick={() => mover(1)}
                  className="absolute inset-y-0 right-0 hidden w-11 items-center justify-end bg-gradient-to-l from-gray-800 via-gray-800/90 to-transparent pr-0.5 text-lg text-gray-300 sm:flex"
                >
                  ›
                </button>
              )}
            </div>
            {visibles.length > 1 && (
              <p
                className="mt-2 text-center text-xs tabular-nums text-gray-400"
                aria-hidden
              >
                {actual + 1}/{visibles.length}
              </p>
            )}
          </>
        )}
      </Card>

      {panelOpen && (
        <Panel
          titulo="Streaming"
          subtitulo={`${videos.length} videos de los canales de streaming`}
          onCerrar={() => setPanelOpen(false)}
        >
          <PorCanal videos={videos} habilitados={habilitados} />
        </Panel>
      )}
    </div>
  );
};
