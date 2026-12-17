// src/components/News/ResumenMode.tsx
// Modo resumen: una historia por pantalla, barra de progreso por partes,
// "Siguiente", y al final "Ya estás al día". Sin nada debajo: se termina ahí.
import React, { useEffect, useRef, useState } from "react";
import type { Story } from "../../services/noticias";
import { TOPIC_LABEL, coverageText, cuando, type Ranked } from "../../services/resumen";
import { ComoLoCuenta, StatusBadge } from "./StoryParts";

type Props = {
  picked: Ranked[];
  showStatus: boolean;
  onSeen: (s: Story) => void;
  onClose: () => void;
};

export const ResumenMode: React.FC<Props> = ({ picked, showStatus, onSeen, onClose }) => {
  // La lista se congela al empezar: si llegan noticias nuevas, no cambia a mitad de camino.
  const [list] = useState(picked);
  const [i, setI] = useState(0);
  const done = i >= list.length;
  const touch = useRef<{ x: number; y: number } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const next = () => {
    if (done) return;
    onSeen(list[i].story); // pasarla = leerla
    setI((n) => n + 1);
  };
  const prev = () => setI((n) => Math.max(0, n - 1));

  // Sin scroll de fondo mientras está abierto
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Al cambiar de historia, volver arriba
  useEffect(() => {
    cardRef.current?.scrollTo({ top: 0 });
  }, [i]);

  // Teclado (para compu): flechas y Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onTouchStart = (e: React.TouchEvent) => {
    touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const t = touch.current;
    touch.current = null;
    if (!t) return;
    const dx = e.changedTouches[0].clientX - t.x;
    const dy = e.changedTouches[0].clientY - t.y;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return; // fue scroll, no deslizar
    if (dx < 0) next();
    else prev();
  };

  const r = list[i];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tu resumen de hoy"
      className="fixed inset-0 z-[100] flex flex-col bg-gray-950 text-white"
      style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {/* Barra de progreso por partes + cerrar */}
      <div className="px-4 pt-3">
        <div className="flex gap-1" aria-hidden>
          {list.map((_, k) => (
            <div
              key={k}
              className={`h-1 flex-1 rounded-full transition-colors ${k < i || done ? "bg-emerald-400" : k === i ? "bg-emerald-400/60" : "bg-gray-700"}`}
            />
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs text-gray-400" aria-live="polite">
            {done ? "Listo" : `${i + 1} de ${list.length}`}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="-mr-2 min-h-[44px] rounded-full px-4 text-sm text-gray-300 hover:bg-white/10"
            aria-label="Cerrar resumen"
          >
            Cerrar ✕
          </button>
        </div>
      </div>

      {done ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <div className="text-5xl" aria-hidden>
            🚌
          </div>
          <h2 className="mt-4 text-2xl font-extrabold">Ya estás al día</h2>
          <p className="mt-2 text-sm text-gray-400">
            {list.length === 1 ? "Viste la historia más importante." : `Viste las ${list.length} historias más importantes.`}
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-8 rounded-xl bg-emerald-500 px-6 py-3 font-semibold text-gray-950 hover:bg-emerald-400"
          >
            Listo
          </button>
        </div>
      ) : (
        <>
          <div
            ref={cardRef}
            className="flex-1 overflow-y-auto px-4 pb-4 pt-5"
            onTouchStart={onTouchStart}
            onTouchEnd={onTouchEnd}
          >
            <div className="mx-auto max-w-xl">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
                  {TOPIC_LABEL[r.story.topic]}
                </span>
                <StatusBadge status={r.status} show={showStatus && r.status !== "nueva"} />
              </div>
              <h2 className="mt-2 text-[1.375rem] font-bold leading-tight break-words">{r.story.title}</h2>
              <p className="mt-3 text-sm text-gray-400">
                {r.story.items.length > 1 ? "Cubren: " : "Lo publicó "}
                <span className="text-gray-200">{coverageText(r.story)}</span>
                {cuando(r.story.lastAt) && <> · {cuando(r.story.lastAt)}</>}
              </p>
              <div className="mt-6">
                <ComoLoCuenta story={r.story} onOpen={() => onSeen(r.story)} />
              </div>
            </div>
          </div>

          <div className="flex gap-3 border-t border-gray-800 px-4 py-3">
            <button
              type="button"
              onClick={prev}
              disabled={i === 0}
              className="rounded-xl px-4 py-3 text-sm font-semibold text-gray-300 hover:bg-white/10 disabled:opacity-30"
            >
              Anterior
            </button>
            <button
              type="button"
              onClick={next}
              className="flex-1 rounded-xl bg-emerald-500 py-3 font-semibold text-gray-950 hover:bg-emerald-400"
            >
              {i === list.length - 1 ? "Terminar" : "Siguiente"}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
