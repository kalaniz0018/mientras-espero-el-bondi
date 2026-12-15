// src/components/News/News.tsx
// "Tu resumen de hoy": todo lo que te importa, en lo que tarda en llegar el bondi.
//
// - Siempre hay un tema elegido (abre en el último que miraste; la primera vez, Economía).
// - Arranca con 3 historias y "Ver más" suma de a poco. Nada de scroll infinito.
// - Puntito verde en lo nuevo desde tu última visita.
// - "Empezar" recorre las mejores historias del tema, una por pantalla.
// Solo se muestra nombre del medio + titular + enlace al original. Sin fotos,
// sin texto copiado, sin etiquetas políticas. El streaming está en su propio widget.
import React, { useMemo, useRef, useState } from "react";
import { Card } from "../UI/Card";
import { DataNotice, Loading } from "../UI/DataNotice";
import { ChipScroller } from "../UI/ChipScroller";
import { MoreButton } from "../UI/MoreButton";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import { useVisitas } from "../../hooks/useVisitas";
import { useFuentes } from "../../hooks/useFuentes";
import { useTemas } from "../../hooks/useTemas";
import { NOTICIAS_CACHE_KEY, NOTICIAS_TTL_MS, fetchNoticias, type TopicId } from "../../services/noticias";
import {
  RESUMEN_MAX,
  TOPIC_LABEL,
  coverageText,
  cuando,
  filtrarFuentes,
  pickResumen,
  rankStories,
  type Ranked,
} from "../../services/resumen";
import { ResumenMode } from "./ResumenMode";
import { ComoLoCuenta } from "./StoryParts";

const LIST_FIRST = 3; // historias visibles de entrada
const LIST_STEP = 3; // cuántas más suma cada "Ver más"
const LIST_MAX = 15; // tope: esto no es un scroll infinito

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

const StoryRow: React.FC<{
  r: Ranked;
  open: boolean;
  showStatus: boolean;
  onToggle: () => void;
  onSeen: () => void;
}> = ({ r, open, showStatus, onToggle, onSeen }) => {
  const s = r.story;
  const nueva = showStatus && r.status !== "vista";
  const dim = showStatus && r.status === "vista" && !open;
  const etiqueta = r.status === "actualizada" ? "Tiene novedades" : "Nueva";
  return (
    <li className="py-1">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`w-full rounded-lg px-2 py-2 text-left transition hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${dim ? "opacity-60" : ""}`}
      >
        <span className="flex items-start gap-2">
          <span className="min-w-0 flex-1 font-semibold leading-snug break-words">{s.title}</span>
          {nueva && (
            <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400" title={etiqueta}>
              <span className="sr-only">{etiqueta}</span>
            </span>
          )}
        </span>
        <span className="mt-1 block text-xs text-gray-400">
          {s.items.length > 1 ? coverageText(s) : s.items[0].source}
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

export const News: React.FC<{ className?: string }> = ({ className = "" }) => {
  const remote = useCachedFetch(NOTICIAS_CACHE_KEY, NOTICIAS_TTL_MS, fetchNoticias);
  const visitas = useVisitas();
  const fuentes = useFuentes();
  const temas = useTemas();
  const [openId, setOpenId] = useState<string | null>(null);
  const [shownCount, setShownCount] = useState(LIST_FIRST);
  const [resumenOpen, setResumenOpen] = useState(false);

  const raw = remote.data;
  const tema = temas.actual;
  // Solo los medios que activaste en Configuración.
  const stories = useMemo(() => (raw ? filtrarFuentes(raw.stories, fuentes.hidden) : []), [raw, fuentes.hidden]);
  const ranked = useMemo(
    () => (tema ? rankStories(stories, [tema], visitas.statusOf, Date.now()) : []),
    [stories, tema, visitas.statusOf]
  );
  const picked = useMemo(() => pickResumen(ranked, RESUMEN_MAX), [ranked]);
  const showStatus = visitas.hasHistory;

  // Lo que ya habías visto va al final (atenuado). El orden se calcula al llegar las
  // noticias o cambiar de tema, no al abrir una: así nada salta de lugar.
  const rankedRef = useRef(ranked);
  rankedRef.current = ranked;
  const order = useMemo(
    () =>
      [...rankedRef.current]
        .sort((a, b) => Number(a.status === "vista") - Number(b.status === "vista"))
        .map((r) => r.story.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stories, tema]
  );
  const byId = new Map(ranked.map((r) => [r.story.id, r]));
  const all = order.map((id) => byId.get(id)).filter((r): r is Ranked => !!r);
  const listTotal = Math.min(all.length, LIST_MAX);
  const list = all.slice(0, Math.min(shownCount, listTotal));

  const medios = raw?.sources.filter((s) => s.ok && s.kind === "news" && !fuentes.hidden.includes(s.id)).length ?? 0;
  const updated = raw?.generatedAt
    ? new Date(raw.generatedAt).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false })
    : null;

  // Temas con algo nuevo (para el puntito en la ficha)
  const temasConNuevas = useMemo(() => {
    const out = new Set<TopicId>();
    if (!showStatus) return out;
    for (const r of rankStories(stories, [], visitas.statusOf, Date.now())) {
      if (r.status !== "vista") out.add(r.story.topic);
    }
    return out;
  }, [stories, visitas.statusOf, showStatus]);

  const elegirTema = (t: TopicId) => {
    setShownCount(LIST_FIRST);
    setOpenId(null);
    temas.elegir(t);
  };

  return (
    <div className={className}>
      <Card title="Tu resumen de hoy" icon="📰">
        {remote.failed && <DataNotice showingCached={!!raw} savedAt={remote.savedAt} onRetry={remote.retry} />}
        {!raw && !remote.failed && <Loading />}

        {raw && (
          <>
            {updated && (
              <p className="text-xs text-gray-400">
                Actualizado {updated} · {medios} medios
              </p>
            )}

            {temas.visibles.length === 0 ? (
              <p className="px-2 py-6 text-sm text-gray-400">No elegiste ningún tema. Podés elegirlos en Configuración.</p>
            ) : (
              <>
                {/* Temas: siempre hay uno elegido */}
                <ChipScroller label="Temas" className="mt-3">
                  {temas.visibles.map((t) => {
                    const on = t === tema;
                    return (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={on}
                        onClick={() => elegirTema(t)}
                        className={`relative min-h-[44px] shrink-0 snap-start rounded-full border px-4 text-sm transition ${on ? "border-emerald-400 bg-emerald-400/10 text-emerald-200" : "border-gray-600 text-gray-300"}`}
                      >
                        {TOPIC_LABEL[t]}
                        {!on && temasConNuevas.has(t) && (
                          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-emerald-400" aria-hidden />
                        )}
                      </button>
                    );
                  })}
                </ChipScroller>

                {/* Lista del tema */}
                {list.length === 0 ? (
                  <p className="px-2 py-6 text-sm text-gray-400">
                    {raw.stories.length > 0 && stories.length === 0
                      ? "Desactivaste todos los medios. Podés elegirlos en Configuración."
                      : "Por ahora no hay noticias de hoy en este tema."}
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
                  shown={list.length}
                  total={listTotal}
                  first={LIST_FIRST}
                  step={LIST_STEP}
                  onChange={setShownCount}
                />

                {picked.length > 0 && tema && (
                  <button
                    type="button"
                    onClick={() => setResumenOpen(true)}
                    className="mt-3 w-full rounded-xl bg-emerald-500 py-3 font-semibold text-gray-950 hover:bg-emerald-400"
                  >
                    Empezar · {plural(picked.length, "historia", "historias")} de {TOPIC_LABEL[tema]}
                  </button>
                )}
              </>
            )}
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
