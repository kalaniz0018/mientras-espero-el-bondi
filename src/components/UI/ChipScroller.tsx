// src/components/UI/ChipScroller.tsx
// Fila que se desliza de costado (fichas, tarjetas). Funciona con el dedo,
// con la rueda del mouse y arrastrando. Flechas y degradé avisan que hay más.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { suave } from "./suave";

/**
 * Fichas en una fila que se desliza de costado: con el dedo, con la rueda del mouse
 * o arrastrando. Una flecha y un degradé avisan que hay más a la derecha.
 */
export const ChipScroller: React.FC<{ children: React.ReactNode; label: string; className?: string; step?: number }> = ({
  children,
  label,
  className = "mt-4",
  step = 160,
}) => {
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

  const scrollBy = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * step, behavior: suave() });

  return (
    <div className={`relative ${className}`}>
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
        className="relative -mx-1 flex snap-x gap-2 overflow-x-auto overscroll-x-contain px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ touchAction: "pan-x pan-y" }}
      >
        {children}
        <span className="w-6 shrink-0" aria-hidden />
      </div>
      {edges.left && (
        <button
          type="button"
          aria-label="Ver anteriores"
          onClick={() => scrollBy(-1)}
          className="absolute inset-y-0 left-0 flex w-11 items-center justify-start bg-gradient-to-r from-gray-800 via-gray-800/90 to-transparent pl-0.5 text-lg text-gray-300"
        >
          ‹
        </button>
      )}
      {edges.right && (
        <button
          type="button"
          aria-label="Ver más"
          onClick={() => scrollBy(1)}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-end bg-gradient-to-l from-gray-800 via-gray-800/90 to-transparent pr-0.5 text-lg text-gray-300"
        >
          ›
        </button>
      )}
    </div>
  );
};
