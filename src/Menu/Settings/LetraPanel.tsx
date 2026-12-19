import React from "react";
import { useLetra, type Letra } from "../../hooks/useLetra";
import { avisarGuardado } from "./guardado";

const OPCIONES: { id: Letra; label: string }[] = [
  { id: "normal", label: "Normal" },
  { id: "grande", label: "Grande" },
];

export const LetraPanel: React.FC = () => {
  const { letra, setLetra } = useLetra();
  return (
    <div className="mb-6 border-b border-gray-700 pb-5">
      <h3 className="text-base font-semibold">Tamaño de letra</h3>
      <div className="mt-3 flex gap-2">
        {OPCIONES.map((o) => {
          const on = letra === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setLetra(o.id);
                avisarGuardado();
              }}
              className={`min-h-[44px] flex-1 rounded-full border px-4 text-sm transition ${
                on
                  ? "border-emerald-400 bg-emerald-400/10 text-emerald-100"
                  : "border-gray-600 text-gray-300"
              }`}
            >
              {on ? "✓ " : ""}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
