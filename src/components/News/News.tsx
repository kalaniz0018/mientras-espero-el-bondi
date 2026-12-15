// src/components/News/News.tsx
// "Tu resumen de hoy": todo lo que te importa, en lo que tarda en llegar el bondi.
//
// Dos niveles:
//  - Vista rápida: lista compacta de historias (tema + titular). Tocás una y ves
//    cómo la cuenta cada medio.
//  - Modo resumen: una historia por pantalla, con barra de progreso, hasta que
//    "Ya estás al día". Sin scroll infinito.
// Solo se muestra nombre del medio + titular + enlace al original. Sin fotos,
// sin texto copiado, sin etiquetas políticas.
import React, { useMemo, useRef, useState } from "react";
import { Card } from "../UI/Card";
import { DataNotice, Loading } from "../UI/DataNotice";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import { useVisitas } from "../../hooks/useVisitas";
import { NOTICIAS_CACHE_KEY, NOTICIAS_TTL_MS, fetchNoticias, type Headline, type TopicId } from "../../services/noticias";
import {
  CHIP_TOPICS,
  MAX_STORIES,
  TOPIC_LABEL,
  coverageText,
  cuando,
  pickResumen,
  rankStories,
  type Minutes,
  type Ranked,
} from "../../services/resumen";
import { ResumenMode } from "./ResumenMode";
import { ComoLoCuenta, StatusBadge } from "./StoryParts";

// ---------------------------------------------------------------------------
// Preferencias (temas y minutos), guardadas en este navegador
// ---------------------------------------------------------------------------

type Prefs = { topics: TopicId[]; minutes: Minutes };
const PREFS_KEY = "meeb:noticias:prefs";

function readPrefs(): Prefs {
  try {
    const p = JSON.parse(localStorage.getItem(PREFS_KEY) ?? "null");
    if (p && Array.isArray(p.topics) && [1, 3, 5].includes(p.minutes)) {
      return { topics: p.topics.filter((t: TopicId) => CHIP_TOPICS.includes(t)), minutes: p.minutes };
    }
  } catch {
    // seguimos con los valores por defecto
  }
  return { topics: [], minutes: 3 };
}

function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(readPrefs);
  const update = (p: Partial<Prefs>) =>
    setPrefs((old) => {
      const next = { ...old, ...p };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // sin guardar, pero funciona igual
      }
      return next;
    });
  return [prefs, update] as const;
}

// ---------------------------------------------------------------------------

const LIST_FIRST = 6; // historias visibles de entrada en la vista rápida
const LIST_MAX = 20; // tope: esto no es un scroll infinito
const WATCH_MAX = 8;

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

const StoryRow: React.FC<{
  r: Ranked;
  open: boolean;
  showStatus: boolean;
  onToggle: () => void;
  onSeen: () => void;
}> = ({ r, open, showStatus, onToggle, onSeen }) => {
  const s = r.story;
  const dim = showStatus && r.status === "vista" && !open;
  return (
    <li className="py-1">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`w-full rounded-lg px-2 py-2 text-left transition hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${dim ? "opacity-55" : ""}`}
      >
        <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
          {TOPIC_LABEL[s.topic]}
          <StatusBadge status={r.status} show={showStatus} />
        </span>
        <span className="mt-1 block font-semibold leading-snug break-words">{s.title}</span>
        <span className="mt-1 block text-xs text-gray-400">
          {s.items.length > 1 ? `${coverageText(s)}` : s.items[0].source}
          {cuando(s.lastAt) && <> · {cuando(s.lastAt)}</>}
        </span>
      </button>
      {open && (
        <div className="px-2 pb-2 pt-1">
          <ComoLoCuenta story={s} onOpen={onSeen} />
        </div>
      )}
    </li>
  );
};

const ParaVer: React.FC<{ items: Headline[] }> = ({ items }) => {
  // El último video de cada canal, para que ninguno tape a los demás.
  const latest = useMemo(() => {
    const byChannel = new Map<string, Headline>();
    for (const h of [...items].sort((a, b) => (b.publishedAt ?? "").localeCompare(a.publishedAt ?? ""))) {
      if (!byChannel.has(h.sourceId)) byChannel.set(h.sourceId, h);
    }
    return [...byChannel.values()].slice(0, WATCH_MAX);
  }, [items]);
  if (latest.length === 0) return null;
  return (
    <details className="group mt-4 rounded-lg border border-gray-700/50">
      <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-3 text-sm font-semibold">
        <span>
          📺 Para ver <span className="font-normal text-gray-400">· streaming y videos</span>
        </span>
        <span className="text-gray-400 transition group-open:rotate-180" aria-hidden>
          ▾
        </span>
      </summary>
      <ul className="divide-y divide-gray-700/50 border-t border-gray-700/50">
        {latest.map((h) => (
          <li key={h.url}>
            <a
              href={h.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block px-3 py-2.5 hover:bg-white/5"
            >
              <span className="block text-xs font-medium text-gray-400">
                {h.source}
                {cuando(h.publishedAt) && <span className="opacity-70"> · {cuando(h.publishedAt)}</span>}
              </span>
              <span className="mt-0.5 block text-sm leading-snug text-gray-200 break-words">{h.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
};

export const News: React.FC<{ className?: string }> = ({ className = "" }) => {
  const remote = useCachedFetch(NOTICIAS_CACHE_KEY, NOTICIAS_TTL_MS, fetchNoticias);
  const visitas = useVisitas();
  const [prefs, setPrefs] = usePrefs();
  const [openId, setOpenId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [resumenOpen, setResumenOpen] = useState(false);

  const feed = remote.data;
  const ranked = useMemo(
    () => (feed ? rankStories(feed.stories, prefs.topics, visitas.statusOf, Date.now()) : []),
    [feed, prefs.topics, visitas.statusOf]
  );
  const picked = useMemo(() => pickResumen(ranked, MAX_STORIES[prefs.minutes]), [ranked, prefs.minutes]);

  const showStatus = visitas.hasHistory;
  const nuevas = ranked.filter((r) => r.status === "nueva").length;
  const actualizadas = ranked.filter((r) => r.status === "actualizada").length;
  // En la lista, lo que ya habías visto va al final (atenuado). El orden se calcula
  // al llegar las noticias o cambiar de tema, no al abrir una: así nada salta de lugar.
  const rankedRef = useRef(ranked);
  rankedRef.current = ranked;
  const order = useMemo(
    () =>
      [...rankedRef.current]
        .sort((a, b) => Number(a.status === "vista") - Number(b.status === "vista"))
        .map((r) => r.story.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [feed, prefs.topics]
  );
  const byId = new Map(ranked.map((r) => [r.story.id, r]));
  const list = order
    .map((id) => byId.get(id))
    .filter((r): r is Ranked => !!r)
    .slice(0, expanded ? LIST_MAX : LIST_FIRST);
  const medios = feed?.sources.filter((s) => s.ok).length ?? 0;
  const updated = feed?.generatedAt
    ? new Date(feed.generatedAt).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false })
    : null;

  const toggleTopic = (t: TopicId) =>
    setPrefs({ topics: prefs.topics.includes(t) ? prefs.topics.filter((x) => x !== t) : [...prefs.topics, t] });

  return (
    <div className={className}>
      <Card title="Tu resumen de hoy" icon="📰">
        {remote.failed && <DataNotice showingCached={!!feed} savedAt={remote.savedAt} onRetry={remote.retry} />}
        {!feed && !remote.failed && <Loading />}

        {feed && (
          <>
            <p className="text-xs text-gray-400">
              {updated && `Actualizado ${updated} · ${medios} medios`}
              {showStatus && (nuevas > 0 || actualizadas > 0) && (
                <>
                  <br />
                  Desde tu última visita: {plural(nuevas, "nueva", "nuevas")}
                  {actualizadas > 0 && ` · ${plural(actualizadas, "actualizada", "actualizadas")}`}
                </>
              )}
            </p>

            {/* ¿Cuánto tiempo tenés? */}
            <div className="mt-4 rounded-xl bg-gray-900/60 p-3">
              <span className="block text-sm text-gray-300">¿Cuánto tiempo tenés?</span>
              <div className="mt-2">
                <div role="radiogroup" aria-label="Duración del resumen" className="grid grid-cols-3 rounded-lg bg-gray-800 p-0.5">
                  {([1, 3, 5] as Minutes[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="radio"
                      aria-checked={prefs.minutes === m}
                      onClick={() => setPrefs({ minutes: m })}
                      className={`whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-semibold transition ${prefs.minutes === m ? "bg-emerald-500 text-gray-950" : "text-gray-300 hover:text-white"}`}
                    >
                      {m} min
                    </button>
                  ))}
                </div>
              </div>
              {picked.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setResumenOpen(true)}
                  className="mt-3 w-full rounded-xl bg-emerald-500 py-3 font-semibold text-gray-950 hover:bg-emerald-400"
                >
                  Empezar · {plural(picked.length, "historia", "historias")}
                </button>
              ) : (
                <p className="mt-3 rounded-xl bg-gray-800/70 py-3 text-center text-sm text-gray-300">
                  ✓ Ya estás al día{prefs.topics.length > 0 && " con tus temas"}
                </p>
              )}
            </div>

            {/* Temas */}
            <div className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Temas">
              <button
                type="button"
                aria-pressed={prefs.topics.length === 0}
                onClick={() => setPrefs({ topics: [] })}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-sm transition ${prefs.topics.length === 0 ? "border-emerald-400 bg-emerald-400/10 text-emerald-200" : "border-gray-600 text-gray-300"}`}
              >
                Todo
              </button>
              {CHIP_TOPICS.map((t) => {
                const on = prefs.topics.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleTopic(t)}
                    className={`shrink-0 rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-emerald-400 bg-emerald-400/10 text-emerald-200" : "border-gray-600 text-gray-300"}`}
                  >
                    {TOPIC_LABEL[t]}
                  </button>
                );
              })}
            </div>

            {/* Vista rápida */}
            {list.length === 0 ? (
              <p className="px-2 py-6 text-sm text-gray-400">No hay historias de hoy para estos temas.</p>
            ) : (
              <ul className="mt-2 divide-y divide-gray-700/40">
                {list.map((r) => (
                  <StoryRow
                    key={r.story.id}
                    r={r}
                    open={openId === r.story.id}
                    showStatus={showStatus}
                    onToggle={() => {
                      const opening = openId !== r.story.id;
                      setOpenId(opening ? r.story.id : null);
                      if (opening) visitas.markSeen(r.story);
                    }}
                    onSeen={() => visitas.markSeen(r.story)}
                  />
                ))}
              </ul>
            )}
            {ranked.length > LIST_FIRST && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="mt-2 px-2 text-xs font-semibold text-emerald-400 hover:underline underline-offset-2"
              >
                {expanded ? "Ver menos" : `Ver todas (${Math.min(ranked.length, LIST_MAX)})`}
              </button>
            )}

            <ParaVer items={feed.watch} />
          </>
        )}
      </Card>

      {resumenOpen && (
        <ResumenMode
          picked={picked}
          showStatus={showStatus}
          onSeen={visitas.markSeen}
          onClose={() => setResumenOpen(false)}
        />
      )}
    </div>
  );
};
