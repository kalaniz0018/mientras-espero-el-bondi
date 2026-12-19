import React from "react";
import { LISTA_DEPORTES } from "../../components/Deportes/datosDeportes";
import { useOrdenDeportes } from "../../hooks/useOrdenDeportes";
import { OrderButtons } from "./OrderButtons";

export const DeportesPanel: React.FC = () => {
  const { orden, mover, restaurar } = useOrdenDeportes();
  const nombre = (id: string) => LISTA_DEPORTES.find((d) => d.id === id)?.nombre ?? id;
  return (
    <div className="mt-6 border-t border-gray-700 pt-5">
      <h3 className="text-base font-semibold">Orden de los deportes</h3>
      <p className="mt-1 text-xs text-gray-400">Con las flechas cambiás el orden de los botones. Se guarda solo.</p>
      <div className="mt-3 space-y-2">
        {orden.map((id, i) => (
          <div key={id} className="flex min-h-[44px] items-center gap-2 rounded-md bg-gray-700/30 pl-3 pr-1 py-0.5">
            <span className="w-5 shrink-0 text-sm tabular-nums text-gray-400">{i + 1}</span>
            <span className="min-w-0 flex-1 text-sm">{nombre(id)}</span>
            <OrderButtons
              onUp={i > 0 ? () => mover(id, -1) : undefined}
              onDown={i < orden.length - 1 ? () => mover(id, 1) : undefined}
              name={nombre(id)}
            />
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={restaurar}
        className="mt-3 min-h-[44px] w-full rounded-md bg-gray-700 text-sm font-medium hover:bg-gray-600"
      >
        Volver al orden original
      </button>
    </div>
  );
};
