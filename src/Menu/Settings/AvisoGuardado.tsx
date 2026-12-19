import React from "react";
import { useAvisoGuardado } from "./guardado";

export const AvisoGuardado: React.FC = () => {
  const { visible, vuelta } = useAvisoGuardado();
  return (
    <div className="pointer-events-none sticky bottom-3 z-10 mt-4 flex h-10 justify-center">
      <p role="status" aria-live="polite" className="sr-only">
        {visible ? "Guardado" : ""}
      </p>
      {visible && (
        <span
          key={vuelta}
          aria-hidden="true"
          className="flex items-center gap-1.5 rounded-full border border-emerald-300/40 bg-gray-900 px-4 text-sm font-semibold text-emerald-200 shadow-lg motion-safe:animate-[aparecer_150ms_ease-out]"
        >
          <span aria-hidden="true">✓</span> Guardado
        </span>
      )}
    </div>
  );
};
