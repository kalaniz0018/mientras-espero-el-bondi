import React from "react";
import { useTema, type Tema } from "../../hooks/useTema";
import { avisarGuardado } from "./guardado";

const OPCIONES: { id: Tema; label: string }[] = [
  { id: "claro", label: "Claro" },
  { id: "oscuro", label: "Oscuro" },
];

export const AparienciaPanel: React.FC = () => {
  const { tema, setTema } = useTema();
  return (
    <div className="mb-6 border-b border-gray-700 pb-5">
      <h3 className="text-base font-semibold">Color de la app</h3>
      <div className="mt-3 flex gap-2">
        {OPCIONES.map((o) => {
          const on = tema === o.id;
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setTema(o.id);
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
