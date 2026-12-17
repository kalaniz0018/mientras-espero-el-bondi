// src/components/UI/DataNotice.tsx
// Aviso chico y discreto para cuando una API no responde.
import React from "react";

type DataNoticeProps = {
  /** true si se están mostrando datos guardados (viejos) en vez de datos nuevos */
  showingCached: boolean;
  savedAt: number | null;
  onRetry?: () => void;
};

const formatHora = (ms: number) =>
  new Date(ms).toLocaleString("es-AR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

export const DataNotice: React.FC<DataNoticeProps> = ({ showingCached, savedAt, onRetry }) => (
  <div
    role="status"
    className="mb-2 flex items-center justify-between gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-xs text-amber-700 dark:text-amber-300"
  >
    <span>
      {showingCached && savedAt
        ? `Sin conexión. Mostrando datos del ${formatHora(savedAt)}`
        : "No pudimos traer los datos. Revisá tu conexión."}
    </span>
    {onRetry && (
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 font-semibold underline underline-offset-2 hover:opacity-80"
      >
        Reintentar
      </button>
    )}
  </div>
);

/** Texto gris de "Cargando…" para el primer pedido sin caché */
export const Loading: React.FC = () => (
  <div className="text-sm text-gray-500 dark:text-gray-400 motion-safe:animate-pulse">Cargando…</div>
);
