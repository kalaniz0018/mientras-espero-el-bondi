import React from "react";
import { LIGAS_FUTBOL } from "../../components/Deportes/datosDeportes";
import { useLigas } from "../../hooks/useLigas";
import { avisarGuardado } from "./guardado";

export const LigasPanel: React.FC = () => {
  const { activa, cambiar, elegidas } = useLigas();
  return (
    <div className="mt-6 border-t border-gray-700 pt-5">
      <h3 className="text-base font-semibold">
        Ligas de fútbol <span className="font-normal text-gray-400">· {elegidas.length} de {LIGAS_FUTBOL.length}</span>
      </h3>
      <p className="mt-1 text-xs text-gray-400">Tocá para activar o desactivar.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {LIGAS_FUTBOL.map((l) => {
          const on = activa(l.id);
          return (
            <button
              key={l.id}
              type="button"
              aria-pressed={on}
              onClick={() => {
                cambiar(l.id, !on);
                avisarGuardado();
              }}
              className={`min-h-[44px] rounded-full border px-4 text-sm transition ${
                on
                  ? "border-emerald-400 bg-emerald-400/10 text-emerald-100"
                  : "border-gray-600 text-gray-400 line-through decoration-gray-500"
              }`}
            >
              {on ? "✓ " : ""}
              {l.nombre}
            </button>
          );
        })}
      </div>
    </div>
  );
};
