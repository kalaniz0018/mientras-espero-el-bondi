// Marco de las pantallas completas que se pasan de a una (Noticias y Datos del INDEC).
import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useAtras } from "../../hooks/useAtras";
import { SECUNDARIO } from "./botones";

type Props = {
  etiqueta: string;
  titulo: string;
  progreso: number; // de 0 a 1
  clave: React.Key; // cambia con cada pantalla
  pie: React.ReactNode;
  onAvanzar: () => void;
  onVolver: () => void;
  onCerrar: () => void;
  children: React.ReactNode;
};

const DESLIZAR = 60;
const BORDE = 24; // los bordes son del gesto "atrás" del teléfono

const escribiendo = (e: Event) => e.target instanceof Element && !!e.target.closest("input, select");

export const Pantallas: React.FC<Props> = ({
  etiqueta,
  titulo,
  progreso,
  clave,
  pie,
  onAvanzar,
  onVolver,
  onCerrar,
  children,
}) => {
  const dialogo = useRef<HTMLDivElement>(null);
  const contenido = useRef<HTMLDivElement>(null);
  const toque = useRef<{ x: number; y: number } | null>(null);

  useAtras(onCerrar);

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
    contenido.current?.scrollTo(0, 0);
  }, [clave]);

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCerrar();
      if (escribiendo(e)) return;
      if (e.key === "ArrowRight") onAvanzar();
      if (e.key === "ArrowLeft") onVolver();
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  });

  const alTocar = (e: React.TouchEvent) => {
    const { clientX: x, clientY: y } = e.touches[0];
    const enBorde = x < BORDE || x > window.innerWidth - BORDE;
    toque.current = enBorde || e.touches.length > 1 || escribiendo(e.nativeEvent) ? null : { x, y };
  };
  const alSoltar = (e: React.TouchEvent) => {
    const t = toque.current;
    toque.current = null;
    if (!t) return;
    const dx = e.changedTouches[0].clientX - t.x;
    const dy = e.changedTouches[0].clientY - t.y;
    if (Math.abs(dx) < DESLIZAR || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) onAvanzar();
    else onVolver();
  };

  return createPortal(
    <div
      ref={dialogo}
      role="dialog"
      aria-modal="true"
      aria-label={etiqueta}
      tabIndex={-1}
      className="fixed inset-0 z-[95] flex flex-col bg-gray-800 text-tinta outline-none motion-safe:animate-[aparecer_150ms_ease-out]"
      style={{ paddingTop: "env(safe-area-inset-top)", paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col">
        <div className="mx-5 mt-4 h-1.5 shrink-0 overflow-hidden rounded-full bg-gray-700" aria-hidden>
          <div
            className="h-full rounded-full bg-emerald-400 motion-safe:transition-[width] motion-safe:duration-300"
            style={{ width: `${progreso * 100}%` }}
          />
        </div>
        <div className="flex items-center justify-between pl-5 pr-2 pt-1">
          <p className="text-sm tabular-nums text-gray-300">{titulo}</p>
          <button type="button" onClick={onCerrar} className={`${SECUNDARIO} border-transparent text-sm`}>
            Cerrar
          </button>
        </div>
        <div
          ref={contenido}
          className="min-h-0 flex-1 touch-pan-y overflow-y-auto overflow-x-hidden overscroll-contain"
          onTouchStart={alTocar}
          onTouchEnd={alSoltar}
          onTouchCancel={() => (toque.current = null)}
          aria-live="polite"
        >
          <div
            key={clave}
            className="flex min-h-full flex-col justify-center px-6 py-4 motion-safe:animate-[pasar_250ms_ease-out]"
          >
            {children}
          </div>
        </div>
        <div className="px-5 pb-5 pt-3">{pie}</div>
      </div>
    </div>,
    document.body,
  );
};
