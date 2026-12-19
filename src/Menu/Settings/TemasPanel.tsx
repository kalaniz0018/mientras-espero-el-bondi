// src/Menu/Settings/TemasPanel.tsx
// Qué temas de noticias ver y en qué orden. Se guarda al tocar.
import React from "react";
import { useTemas } from "../../hooks/useTemas";
import { TOPIC_LABEL } from "../../services/resumen";
import { OrderButtons } from "./OrderButtons";
import { avisarGuardado } from "./guardado";

export const TemasPanel: React.FC = () => {
  const temas = useTemas();
  return (
    <div className="mt-6 border-t border-gray-700 pt-5">
      <h3 className="text-base font-semibold">Temas de noticias</h3>
      <p className="mt-1 text-xs text-gray-400">Elegí cuáles ver y en qué orden.</p>
      <div className="mt-3 space-y-2">
        {temas.order.map((t, i) => (
          <div key={t} className="flex items-center gap-2 rounded-md bg-gray-700/30 pl-3 pr-1 py-0.5">
            <label className="flex flex-1 min-w-0 min-h-[44px] cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={temas.isShown(t)}
                onChange={(e) => {
                  temas.mostrar(t, e.target.checked);
                  avisarGuardado();
                }}
                className="accent-emerald-500 h-5 w-5 sm:h-4 sm:w-4 shrink-0"
              />
              <span className="text-sm">{TOPIC_LABEL[t]}</span>
            </label>
            <OrderButtons
              onUp={i > 0 ? () => {
                temas.mover(t, -1);
                avisarGuardado();
              } : undefined}
              onDown={i < temas.order.length - 1 ? () => {
                temas.mover(t, 1);
                avisarGuardado();
              } : undefined}
              name={TOPIC_LABEL[t]}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
