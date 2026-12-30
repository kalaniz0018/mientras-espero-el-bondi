// src/Menu/Settings/FuentesPanel.tsx
// Elegir qué medios y qué canales de streaming mostrar en las tarjetas Noticias y Streaming.
// Solo el nombre del medio, sin etiquetas. Se guarda al tocar (en este navegador).
import React from "react";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import { useFuentes } from "../../hooks/useFuentes";
import { avisarGuardado } from "./guardado";
import { NOTICIAS_CACHE_KEY, NOTICIAS_TTL_MS, fetchNoticias } from "../../services/noticias";

type Fuente = { id: string; name: string };

const Grupo: React.FC<{
  titulo: string;
  fuentes: Fuente[];
  isShown: (id: string) => boolean;
  setShown: (ids: string[], shown: boolean) => void;
}> = ({ titulo, fuentes, isShown, setShown }) => {
  if (fuentes.length === 0) return null;
  const ids = fuentes.map((f) => f.id);
  const activos = ids.filter(isShown).length;
  return (
    <section className="mt-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">
          {titulo} <span className="font-normal text-gray-400">· {activos} de {ids.length}</span>
        </h4>
      </div>
      <div className="mt-2 flex gap-2 text-xs">
        <button
          type="button"
          onClick={() => setShown(ids, true)}
          className="min-h-[44px] rounded-md bg-gray-700/60 px-4 font-semibold hover:bg-gray-700"
        >
          Todos
        </button>
        <button
          type="button"
          onClick={() => setShown(ids, false)}
          className="min-h-[44px] rounded-md bg-gray-700/60 px-4 font-semibold hover:bg-gray-700"
        >
          Ninguno
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {fuentes.map((f) => {
          const on = isShown(f.id);
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={on}
              onClick={() => setShown([f.id], !on)}
              className={`min-h-[44px] rounded-full border px-4 text-sm transition ${
                on
                  ? "border-emerald-400 bg-emerald-400/10 text-emerald-100"
                  : "border-gray-600 text-gray-400 line-through decoration-gray-500"
              }`}
            >
              {on ? "✓ " : ""}
              {f.name}
            </button>
          );
        })}
      </div>
    </section>
  );
};

export const FuentesPanel: React.FC = () => {
  const remote = useCachedFetch(NOTICIAS_CACHE_KEY, NOTICIAS_TTL_MS, fetchNoticias);
  const { isShown, setShown: cambiar } = useFuentes();
  const setShown = (ids: string[], shown: boolean) => {
    cambiar(ids, shown);
    avisarGuardado();
  };
  const sources = remote.data?.sources ?? [];
  const byName = (a: Fuente, b: Fuente) => a.name.localeCompare(b.name, "es");
  const medios = sources.filter((s) => s.kind === "news").sort(byName);
  const streaming = sources.filter((s) => s.kind === "stream").sort(byName);
  const cargando = (
    <p className="mt-3 text-sm text-gray-400">{remote.failed ? "No pudimos cargar la lista." : "Cargando…"}</p>
  );

  return (
    <>
      <div className="mt-6 border-t border-gray-700 pt-5">
        <h3 className="text-base font-semibold">Noticias</h3>
        <p className="mt-1 text-xs text-gray-400">Tocá para activar o desactivar.</p>
        {sources.length === 0 ? cargando : <Grupo titulo="Medios" fuentes={medios} isShown={isShown} setShown={setShown} />}
      </div>
      <div className="mt-6 border-t border-gray-700 pt-5">
        <h3 className="text-base font-semibold">Streaming</h3>
        <p className="mt-1 text-xs text-gray-400">Tocá para activar o desactivar.</p>
        {sources.length === 0 ? cargando : <Grupo titulo="Canales" fuentes={streaming} isShown={isShown} setShown={setShown} />}
      </div>
    </>
  );
};
