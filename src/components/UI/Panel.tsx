import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAtras } from "../../hooks/useAtras";

type PanelProps = {
  titulo: string;
  subtitulo?: string;
  onCerrar: () => void;
  children: React.ReactNode;
};

const ENFOCABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const UMBRAL_CIERRE = 90;

export const Panel: React.FC<PanelProps> = ({
  titulo,
  subtitulo,
  onCerrar,
  children,
}) => {
  useAtras(onCerrar);
  const hoja = useRef<HTMLDivElement>(null);
  const cuerpo = useRef<HTMLDivElement>(null);
  const cerrarBtn = useRef<HTMLButtonElement>(null);
  const cerrarRef = useRef(onCerrar);
  cerrarRef.current = onCerrar;
  const arrastre = useRef<{ y: number; activo: boolean } | null>(null);
  const [bajada, setBajada] = useState(0);
  const tituloId = useRef(`panel-${Math.random().toString(36).slice(2)}`).current;

  useEffect(() => {
    const antesFoco = document.activeElement as HTMLElement | null;
    const antesOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    cerrarBtn.current?.focus();

    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cerrarRef.current();
        return;
      }
      if (e.key !== "Tab" || !hoja.current) return;
      const lista = [
        ...hoja.current.querySelectorAll<HTMLElement>(ENFOCABLES),
      ];
      if (lista.length === 0) return;
      const primero = lista[0];
      const ultimo = lista[lista.length - 1];
      const actual = document.activeElement;
      if (e.shiftKey && (actual === primero || !hoja.current.contains(actual))) {
        e.preventDefault();
        ultimo.focus();
      } else if (!e.shiftKey && (actual === ultimo || !hoja.current.contains(actual))) {
        e.preventDefault();
        primero.focus();
      }
    };
    document.addEventListener("keydown", alTeclear);
    return () => {
      document.removeEventListener("keydown", alTeclear);
      document.body.style.overflow = antesOverflow;
      antesFoco?.focus?.();
    };
  }, []);

  const alTocar = (e: React.TouchEvent) => {
    const arriba = (cuerpo.current?.scrollTop ?? 0) <= 0;
    arrastre.current = { y: e.touches[0].clientY, activo: arriba };
  };

  const alMover = (e: React.TouchEvent) => {
    const a = arrastre.current;
    if (!a || !a.activo) return;
    const dy = e.touches[0].clientY - a.y;
    if (dy > 0 && (cuerpo.current?.scrollTop ?? 0) <= 0) setBajada(dy);
    else if (bajada !== 0) setBajada(0);
  };

  const alSoltar = () => {
    const cerrar = bajada > UMBRAL_CIERRE;
    arrastre.current = null;
    setBajada(0);
    if (cerrar) onCerrar();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-gray-950/65 backdrop-blur-[5px] motion-safe:animate-[aparecer_150ms_ease-out] sm:items-center sm:p-4"
      onClick={onCerrar}
    >
      <div
        ref={hoja}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={alTocar}
        onTouchMove={alMover}
        onTouchEnd={alSoltar}
        onTouchCancel={alSoltar}
        style={{
          transform: bajada ? `translateY(${bajada}px)` : undefined,
          paddingBottom: "env(safe-area-inset-bottom)",
        }}
        className={`flex max-h-[92dvh] w-full flex-col rounded-t-2xl border-t border-gray-700 bg-gray-800 text-gray-100 shadow-2xl motion-safe:animate-[subir_220ms_ease-out] sm:max-h-[85vh] sm:max-w-[460px] sm:rounded-3xl sm:border ${bajada ? "" : "motion-safe:transition-transform"}`}
      >
        <div className="flex justify-center pt-2 sm:hidden" aria-hidden>
          <span className="h-1.5 w-10 rounded-full bg-gray-600" />
        </div>
        <div className="flex items-start gap-2 border-b border-gray-700/60 py-2 pl-4 pr-2">
          <div className="min-w-0 flex-1 py-1.5">
            <h2 id={tituloId} className="text-lg font-bold leading-snug break-words">
              {titulo}
            </h2>
            {subtitulo && (
              <p className="text-xs text-gray-400">{subtitulo}</p>
            )}
          </div>
          <button
            ref={cerrarBtn}
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-gray-200 hover:bg-tinta/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
          >
            ✕
          </button>
        </div>
        <div
          ref={cuerpo}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-4 pt-1"
        >
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
};
