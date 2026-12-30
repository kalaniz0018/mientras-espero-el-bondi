// Las noticias de a una: pantalla completa, sin avance automático.
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAtras } from "../../hooks/useAtras";
import type { Story } from "../../services/noticias";
import { coverageText, cuando } from "../../services/resumen";

type Props = {
  tema: string;
  historias: Story[];
  inicio: number;
  siguiente: { texto: string; ir: () => void } | null;
  onVista: (s: Story) => void;
  onTerminar: () => void;
  onCerrar: () => void;
};

const PRIMARIO =
  "min-h-[52px] rounded-xl bg-emerald-400 px-4 text-base font-bold text-gray-900 hover:bg-emerald-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 focus-visible:ring-offset-2 focus-visible:ring-offset-gray-800";
const SECUNDARIO =
  "min-h-[52px] rounded-xl border border-gray-600 px-4 text-base font-semibold text-gray-200 hover:bg-tinta/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:opacity-40";
const NOTA =
  "inline-flex min-h-[48px] items-center rounded-xl border border-emerald-400 px-4 text-base font-semibold text-emerald-400 hover:bg-emerald-400/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400";

const DESLIZAR = 60;
const BORDE = 24; // los bordes son del gesto "atrás" del teléfono

const Historia: React.FC<{ story: Story }> = ({ story }) => {
  const [elegir, setElegir] = useState(false);
  const { items } = story;
  const hora = cuando(story.lastAt);
  // El resumen del titular que se muestra; si ese medio no manda, el de otro que la cubra.
  const conResumen =
    items.find((h) => h.resumen && h.title === story.title) ?? items.find((h) => h.resumen);
  return (
    <>
      <p className="text-sm text-gray-300">
        {coverageText(story)}
        {hora && <> · {hora}</>}
      </p>
      <h2 className="mt-3 break-words text-pretty text-2xl font-bold leading-snug">{story.title}</h2>
      {conResumen && (
        <>
          <p className="mt-4 break-words text-lg leading-relaxed text-gray-200">{conResumen.resumen}</p>
          {items.length > 1 && (
            <p className="mt-2 text-sm text-gray-400">Resumen de {conResumen.source}</p>
          )}
        </>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        {items.length > 1 && !elegir ? (
          <button type="button" onClick={() => setElegir(true)} className={NOTA}>
            Leer la nota completa
          </button>
        ) : (
          items.map((h) => (
            <a key={h.url} href={h.url} target="_blank" rel="noopener noreferrer" className={NOTA}>
              {items.length > 1 ? h.source : "Leer la nota completa"}
              <span className="sr-only"> (abre {h.source} en otra pestaña)</span>
            </a>
          ))
        )}
      </div>
    </>
  );
};

export const Historias: React.FC<Props> = ({
  tema,
  historias,
  inicio,
  siguiente,
  onVista,
  onTerminar,
  onCerrar,
}) => {
  // La lista se congela al abrir: si llegan noticias nuevas, aparecen la próxima vez.
  const [lista] = useState(historias);
  const [desde] = useState(inicio);
  const [i, setI] = useState(inicio);
  const dialogo = useRef<HTMLDivElement>(null);
  const toque = useRef<{ x: number; y: number } | null>(null);
  const total = lista.length;
  const fin = i >= total;

  useAtras(onCerrar);

  const avanzar = () => setI((n) => Math.min(total, n + 1));
  const volver = () => setI((n) => Math.max(0, n - 1));

  const avisos = useRef({ onVista, onTerminar });
  useEffect(() => {
    avisos.current = { onVista, onTerminar };
  });
  useEffect(() => {
    if (i < total) avisos.current.onVista(lista[i]);
    else avisos.current.onTerminar();
  }, [i, total, lista]);

  // Mientras está abierta, lo de atrás no se mueve ni recibe foco.
  useEffect(() => {
    const raiz = document.getElementById("root");
    const foco = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (raiz) raiz.inert = true;
    dialogo.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      if (raiz) raiz.inert = false;
      foco?.focus?.({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCerrar();
      if (e.key === "ArrowRight") avanzar();
      if (e.key === "ArrowLeft") volver();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  });

  const alTocar = (e: React.TouchEvent) => {
    const { clientX: x, clientY: y } = e.touches[0];
    const enBorde = x < BORDE || x > window.innerWidth - BORDE;
    toque.current = enBorde || e.touches.length > 1 ? null : { x, y };
  };
  const alSoltar = (e: React.TouchEvent) => {
    const t = toque.current;
    toque.current = null;
    if (!t) return;
    const dx = e.changedTouches[0].clientX - t.x;
    const dy = e.changedTouches[0].clientY - t.y;
    if (Math.abs(dx) < DESLIZAR || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) avanzar();
    else volver();
  };

  const recorridas = total - desde;

  return createPortal(
    <div
      ref={dialogo}
      role="dialog"
      aria-modal="true"
      aria-label={`Historias de ${tema}`}
      tabIndex={-1}
      className="fixed inset-0 z-[95] flex flex-col bg-gray-800 text-tinta outline-none motion-safe:animate-[aparecer_150ms_ease-out]"
      style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col">
        <div className="mx-5 mt-4 h-1.5 overflow-hidden rounded-full bg-gray-700" aria-hidden>
          <div
            className="h-full rounded-full bg-emerald-400 motion-safe:transition-[width] motion-safe:duration-300"
            style={{ width: `${(Math.min(i + 1, total) / total) * 100}%` }}
          />
        </div>
        <div className="flex items-center justify-between pl-5 pr-2 pt-1">
          <p className="text-sm tabular-nums text-gray-300">
            {tema}
            {!fin && ` · ${i + 1} de ${total}`}
          </p>
          <button
            type="button"
            onClick={onCerrar}
            className="min-h-[48px] rounded-xl px-4 text-sm font-semibold text-gray-200 hover:bg-tinta/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            Cerrar
          </button>
        </div>

        <div
          className="min-h-0 flex-1 touch-pan-y overflow-y-auto overflow-x-hidden overscroll-contain"
          onTouchStart={alTocar}
          onTouchEnd={alSoltar}
          onTouchCancel={() => (toque.current = null)}
          aria-live="polite"
        >
          <div
            key={i}
            className="flex min-h-full flex-col justify-center px-6 py-6 motion-safe:animate-[pasar_250ms_ease-out]"
          >
            {fin ? (
              <div className="text-center">
                <h2 className="text-2xl font-bold">Ya está al día</h2>
                <p className="mt-3 text-base text-gray-300">
                  {recorridas === 1
                    ? `Recorrió la última historia de ${tema}.`
                    : `Recorrió ${recorridas} historias de ${tema}.`}
                </p>
              </div>
            ) : (
              <Historia story={lista[i]} />
            )}
          </div>
        </div>

        {fin ? (
          <div className="flex flex-col gap-3 px-5 pb-5 pt-4">
            {siguiente && (
              <button type="button" onClick={siguiente.ir} className={PRIMARIO}>
                {siguiente.texto}
              </button>
            )}
            <button type="button" onClick={onCerrar} className={siguiente ? SECUNDARIO : PRIMARIO}>
              Listo
            </button>
          </div>
        ) : (
          <div className="flex gap-3 px-5 pb-5 pt-4">
            <button type="button" onClick={volver} disabled={i === 0} className={SECUNDARIO}>
              Anterior
            </button>
            <button type="button" onClick={avanzar} className={`flex-1 ${PRIMARIO}`}>
              {i === total - 1 ? "Terminar" : "Siguiente"}
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
};
