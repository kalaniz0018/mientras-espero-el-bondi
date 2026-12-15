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
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card } from "../UI/Card";
import { DataNotice, Loading } from "../UI/DataNotice";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import { useVisitas } from "../../hooks/useVisitas";
import { useFuentes } from "../../hooks/useFuentes";
import { NOTICIAS_CACHE_KEY, NOTICIAS_TTL_MS, fetchNoticias, type Headline, type Story, type TopicId } from "../../services/noticias";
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
const LIST_STEP = 5; // cuántas más suma cada "Ver más"
const LIST_MAX = 20; // tope: esto no es un scroll infinito
const WATCH_FIRST = 3;
const WATCH_STEP = 3;
const WATCH_MAX = 9;

/** Saca de cada historia los medios que ocultaste. Si no queda ninguno, la historia se va. */
function filtrarFuentes(stories: Story[], hidden: string[]): Story[] {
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

/**
 * Fichas en una fila que se desliza de costado: con el dedo, con la rueda del mouse
 * o arrastrando. Una flecha y un degradé avisan que hay más a la derecha.
 */
const ChipScroller: React.FC<{ children: React.ReactNode; label: string }> = ({ children, label }) => {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    // La rueda del mouse (vertical) mueve las fichas de costado
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth) return;
      const atStart = el.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && e.deltaY > 0;
      if (atStart || atEnd) return; // dejamos que la página siga bajando
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", update);
    };
  }, [update]);

  const scrollBy = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * 160, behavior: "smooth" });

  return (
    <div className="relative mt-4">
      <div
        ref={ref}
        role="group"
        aria-label={label}
        onScroll={update}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || !ref.current) return;
          drag.current = { x: e.clientX, left: ref.current.scrollLeft, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !ref.current) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 5) d.moved = true;
          if (d.moved) ref.current.scrollLeft = d.left - dx;
        }}
        onPointerUp={() => setTimeout(() => (drag.current = null), 0)}
        onPointerLeave={() => (drag.current = null)}
        onClickCapture={(e) => {
          // Si fue un arrastre, no cuenta como toque en una ficha
          if (drag.current?.moved) {
            e.stopPropagation();
            e.preventDefault();
          }
        }}
        className="-mx-1 flex snap-x gap-2 overflow-x-auto overscroll-x-contain px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ touchAction: "pan-x pan-y" }}
      >
        {children}
        <span className="w-6 shrink-0" aria-hidden />
      </div>
      {edges.left && (
        <button
          type="button"
          aria-label="Ver temas anteriores"
          onClick={() => scrollBy(-1)}
          className="absolute inset-y-0 left-0 flex w-10 items-center justify-start bg-gradient-to-r from-gray-800 via-gray-800/90 to-transparent pl-0.5 text-lg text-gray-300"
        >
          ‹
        </button>
      )}
      {edges.right && (
        <button
          type="button"
          aria-label="Ver más temas"
          onClick={() => scrollBy(1)}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-end bg-gradient-to-l from-gray-800 via-gray-800/90 to-transparent pr-0.5 text-lg text-gray-300"
        >
          ›
        </button>
      )}
    </div>
  );
};

/** "Ver más" de a poco, y "Ver menos" cuando ya está todo */
const MoreButton: React.FC<{ shown: number; total: number; first: number; onChange: (n: number) => void; step: number }> = ({
  shown,
  total,
  first,
  onChange,
  step,
}) => {
  if (total <= first) return null;
  const quedan = total - shown;
  return (
    <button
      type="button"
      onClick={() => onChange(quedan > 0 ? Math.min(total, shown + step) : first)}
      className="mt-2 w-full rounded-lg py-2.5 text-sm font-semibold text-emerald-400 hover:bg-white/5"
    >
      {quedan > 0 ? `Ver ${Math.min(step, quedan)} más` : "Ver menos"}
    </button>
  );
};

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
  const [shown, setShown] = useState(WATCH_FIRST);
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
        {latest.slice(0, shown).map((h) => (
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
      <div className="px-2 pb-1">
        <MoreButton shown={shown} total={latest.length} first={WATCH_FIRST} step={WATCH_STEP} onChange={setShown} />
      </div>
    </details>
  );
};

export const News: React.FC<{ className?: string }> = ({ className = "" }) => {
  const remote = useCachedFetch(NOTICIAS_CACHE_KEY, NOTICIAS_TTL_MS, fetchNoticias);
  const visitas = useVisitas();
  const [prefs, setPrefs] = usePrefs();
  const [openId, setOpenId] = useState<string | null>(null);
  const [shownCount, setShownCount] = useState(LIST_FIRST);
  const fuentes = useFuentes();
  const [resumenOpen, setResumenOpen] = useState(false);

  const raw = remote.data;
  // Lo que elegiste en Configuración: solo esos medios y canales.
  const feed = useMemo(
    () =>
      raw && {
        ...raw,
        stories: filtrarFuentes(raw.stories, fuentes.hidden),
        watch: raw.watch.filter((h) => !fuentes.hidden.includes(h.sourceId)),
      },
    [raw, fuentes.hidden]
  );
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
    .slice(0, shownCount);
  const listTotal = Math.min(order.length, LIST_MAX);
  const medios = feed?.sources.filter((s) => s.ok).length ?? 0;
  const updated = feed?.generatedAt
    ? new Date(feed.generatedAt).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false })
    : null;

  const toggleTopic = (t: TopicId) => {
    setShownCount(LIST_FIRST);
    setPrefs({ topics: prefs.topics.includes(t) ? prefs.topics.filter((x) => x !== t) : [...prefs.topics, t] });
  };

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
            <ChipScroller label="Temas">
              <button
                type="button"
                aria-pressed={prefs.topics.length === 0}
                onClick={() => {
                  setShownCount(LIST_FIRST);
                  setPrefs({ topics: [] });
                }}
                className={`shrink-0 snap-start rounded-full border px-3 py-1.5 text-sm transition ${prefs.topics.length === 0 ? "border-emerald-400 bg-emerald-400/10 text-emerald-200" : "border-gray-600 text-gray-300"}`}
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
                    className={`shrink-0 snap-start rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-emerald-400 bg-emerald-400/10 text-emerald-200" : "border-gray-600 text-gray-300"}`}
                  >
                    {TOPIC_LABEL[t]}
                  </button>
                );
              })}
            </ChipScroller>

            {/* Vista rápida */}
            {list.length === 0 ? (
              <p className="px-2 py-6 text-sm text-gray-400">
                {raw && raw.stories.length > 0 && feed && feed.stories.length === 0
                  ? "Desactivaste todos los medios. Podés elegirlos en Configuración."
                  : "No hay historias de hoy para estos temas."}
              </p>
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
            <MoreButton
              shown={Math.min(shownCount, listTotal)}
              total={listTotal}
              first={LIST_FIRST}
              step={LIST_STEP}
              onChange={setShownCount}
            />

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
