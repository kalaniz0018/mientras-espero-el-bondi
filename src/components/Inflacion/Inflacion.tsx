import React from "react";
import { Card } from "../UI/Card";
import { DataNotice, Loading } from "../UI/DataNotice";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import {
  INFLACION_CACHE_KEY,
  INFLACION_TTL_MS,
  fetchInflacion,
} from "../../services/inflacion";

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

const nombreMes = (fecha: string) => MESES[Number(fecha.slice(5, 7)) - 1] ?? "";

export const Inflacion: React.FC<{ className?: string }> = ({
  className = "",
}) => {
  const remote = useCachedFetch(
    INFLACION_CACHE_KEY,
    INFLACION_TTL_MS,
    fetchInflacion,
  );
  const dato = remote.data;

  return (
    <div className={className}>
      <Card title="Inflación y alquiler" icon="📈">
        {remote.failed && (
          <DataNotice
            showingCached={!!dato}
            savedAt={remote.savedAt}
            onRetry={remote.retry}
          />
        )}
        {!dato && !remote.failed && <Loading />}

        {dato && (
          <>
            <p className="mt-1 text-xs text-gray-400">
              Inflación del último mes
            </p>
            <p className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold tabular-nums">
                {dato.valor.toLocaleString("es-AR", {
                  maximumFractionDigits: 1,
                })}
                %
              </span>
              <span className="text-sm text-gray-400">
                {nombreMes(dato.fecha)}
              </span>
            </p>
          </>
        )}

        <p className="mt-4 text-sm text-gray-300">Tu alquiler</p>
        <button
          type="button"
          className="mt-2 h-12 w-full rounded-lg bg-green-400 font-bold text-gray-900 transition hover:bg-green-300 focus:outline-none focus:ring-2 focus:ring-green-400/50"
        >
          Calcular mi ajuste
        </button>

        <p className="mt-3 text-center text-xs text-gray-500">Fuente: INDEC</p>
      </Card>
    </div>
  );
};
