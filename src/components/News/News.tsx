import React, { useMemo, useRef, useState } from "react";
import { Card } from "../UI/Card";
import { DataNotice, Loading } from "../UI/DataNotice";
import { ChipScroller } from "../UI/ChipScroller";
import { Panel } from "../UI/Panel";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import { useVisitas } from "../../hooks/useVisitas";
import { useFuentes } from "../../hooks/useFuentes";
import { useTemas } from "../../hooks/useTemas";
import {
  NOTICIAS_CACHE_KEY,
  NOTICIAS_TTL_MS,
  fetchNoticias,
  type TopicId,
} from "../../services/noticias";
import {
  TOPIC_LABEL,
  coverageText,
  cuando,
  filtrarFuentes,
  rankStories,
  type Ranked,
} from "../../services/resumen";
import { ComoLoCuenta } from "./StoryParts";
import { Historias } from "./Historias";

const EN_CARD = 5;

const plural = (n: number, uno: string, varios: string) =>
  `${n} ${n === 1 ? uno : varios}`;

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
        className={`w-full rounded-lg px-2 py-2 text-left transition hover:bg-tinta/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${dim ? "text-gray-300" : ""}`}
      >
        <span className="flex items-start gap-2">
          <span className="min-w-0 flex-1 font-semibold leading-snug break-words">
            {s.title}
          </span>
          {nueva && (
            <span
              aria-hidden
              className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400"
            />
          )}
        </span>
        <span className="mt-1 block text-xs text-gray-400">
          {s.items.length > 1 ? coverageText(s) : s.items[0].source}
          {cuando(s.lastAt) && <> · {cuando(s.lastAt)}</>}
          {nueva && <span className="font-semibold text-emerald-300"> · {etiqueta}</span>}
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
  const remote = useCachedFetch(
    NOTICIAS_CACHE_KEY,
    NOTICIAS_TTL_MS,
    fetchNoticias,
  );
  const visitas = useVisitas();
  const fuentes = useFuentes();
  const temas = useTemas();
  const [openId, setOpenId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [historiasOpen, setHistoriasOpen] = useState(false);

  const raw = remote.data;
  const tema = temas.actual;
  // Solo los medios que activaste en Configuración.
  const stories = useMemo(
    () => (raw ? filtrarFuentes(raw.stories, fuentes.hidden) : []),
    [raw, fuentes.hidden],
  );
  const ranked = useMemo(
    () =>
      tema ? rankStories(stories, [tema], visitas.statusOf, Date.now()) : [],
    [stories, tema, visitas.statusOf],
  );
  const showStatus = visitas.hasHistory;

  // Lo que ya habías visto va al final (atenuado). El orden se calcula al llegar las
  // noticias o cambiar de tema, no al abrir una: así nada salta de lugar.
  const rankedRef = useRef(ranked);
  rankedRef.current = ranked;
  const order = useMemo(
    () =>
      [...rankedRef.current]
        .sort(
          (a, b) => Number(a.status === "vista") - Number(b.status === "vista"),
        )
        .map((r) => r.story.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stories, tema],
  );
  const byId = new Map(ranked.map((r) => [r.story.id, r]));
  const all = order.map((id) => byId.get(id)).filter((r): r is Ranked => !!r);
  const list = all.slice(0, EN_CARD);

  const fila = (r: Ranked) => (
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
  );

  const medios =
    raw?.sources.filter(
      (s) => s.ok && s.kind === "news" && !fuentes.hidden.includes(s.id),
    ).length ?? 0;
  const updated = raw?.generatedAt
    ? new Date(raw.generatedAt).toLocaleTimeString("es-AR", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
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
    setOpenId(null);
    temas.elegir(t);
  };

  // Modo historias: las ya vistas quedan atrás y se sigue por la primera sin ver.
  const pendientes = all.filter((r) => r.status !== "vista");
  const vistas = all.filter((r) => r.status === "vista");
  const soloNuevas =
    !!tema && visitas.terminados.includes(tema) && vistas.length > 0 && pendientes.length > 0;
  const empezarDeCero = pendientes.length === 0 || soloNuevas;
  const recorrido = pendientes.length === 0 ? all : soloNuevas ? pendientes : [...vistas, ...pendientes];
  const nombre = tema ? TOPIC_LABEL[tema] : "";
  const textoBoton =
    pendientes.length === 0
      ? `Volver a ver · ${plural(all.length, "historia", "historias")} de ${nombre}`
      : soloNuevas
        ? `Empezar · ${plural(pendientes.length, "historia nueva", "historias nuevas")} de ${nombre}`
        : vistas.length > 0
          ? `Seguir · ${pendientes.length === 1 ? "queda 1" : `quedan ${pendientes.length}`} de ${nombre}`
          : `Empezar · ${plural(all.length, "historia", "historias")} de ${nombre}`;

  // Al terminar un tema se ofrece el próximo que tenga algo sin ver.
  const proximoTema = () => {
    if (!historiasOpen || !tema) return null;
    const desde = temas.visibles.indexOf(tema) + 1;
    const otros = [...temas.visibles.slice(desde), ...temas.visibles.slice(0, desde - 1)];
    for (const t of otros) {
      const n = rankStories(stories, [t], visitas.statusOf, Date.now()).filter(
        (r) => r.status !== "vista",
      ).length;
      if (n > 0)
        return {
          texto: `Seguir con ${TOPIC_LABEL[t]} · ${plural(n, "historia", "historias")}`,
          ir: () => elegirTema(t),
        };
    }
    return null;
  };

  // Con todos los medios desactivados, la tarjeta no se muestra.
  const todos = raw?.sources.filter((s) => s.kind === "news") ?? [];
  if (todos.length > 0 && todos.every((s) => fuentes.hidden.includes(s.id))) return null;

  return (
    <div className={className}>
      <Card title="Noticias" icon="📰">
        {remote.failed && (
          <DataNotice
            showingCached={!!raw}
            savedAt={remote.savedAt}
            onRetry={remote.retry}
          />
        )}
        {!raw && !remote.failed && <Loading />}

        {raw && (
          <>
            {updated && (
              <p className="text-xs text-gray-400">
                Actualizado {updated} · {medios} medios
              </p>
            )}

            {temas.visibles.length === 0 ? (
              <p className="px-2 py-6 text-sm text-gray-400">
                No elegiste ningún tema. Podés elegirlos en Configuración.
              </p>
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
                          <>
                            <span
                              className="absolute right-1 top-1 h-2 w-2 rounded-full bg-emerald-400"
                              aria-hidden
                            />
                            <span className="sr-only">, con novedades</span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </ChipScroller>

                {all.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHistoriasOpen(true)}
                    aria-haspopup="dialog"
                    className="mt-3 min-h-[48px] w-full rounded-xl bg-emerald-400 px-3 py-2 font-semibold leading-snug text-gray-900 hover:bg-emerald-300"
                  >
                    {textoBoton}
                  </button>
                )}

                {/* Lista del tema */}
                {list.length === 0 ? (
                  <p className="px-2 py-6 text-sm text-gray-400">
                    Por ahora no hay noticias de hoy en este tema.
                  </p>
                ) : (
                  <ul className="mt-2 divide-y divide-gray-700/40">
                    {list.map(fila)}
                  </ul>
                )}
                {all.length > EN_CARD && (
                  <button
                    type="button"
                    onClick={() => setPanelOpen(true)}
                    aria-haspopup="dialog"
                    className="mt-2 min-h-[44px] w-full rounded-lg py-2.5 text-sm font-semibold text-emerald-400 hover:bg-tinta/5"
                  >
                    Ver todas ({all.length})
                  </button>
                )}

              </>
            )}
          </>
        )}
      </Card>

      {panelOpen && tema && (
        <Panel
          titulo={TOPIC_LABEL[tema]}
          subtitulo={plural(all.length, "noticia de hoy", "noticias de hoy")}
          onCerrar={() => setPanelOpen(false)}
        >
          <ul className="divide-y divide-gray-700/40">{all.map(fila)}</ul>
        </Panel>
      )}

      {historiasOpen && tema && recorrido.length > 0 && (
        <Historias
          key={tema}
          tema={nombre}
          historias={recorrido.map((r) => r.story)}
          inicio={empezarDeCero ? 0 : vistas.length}
          siguiente={proximoTema()}
          onVista={visitas.markSeen}
          onTerminar={() => visitas.terminar(tema)}
          onCerrar={() => setHistoriasOpen(false)}
        />
      )}

    </div>
  );
};
