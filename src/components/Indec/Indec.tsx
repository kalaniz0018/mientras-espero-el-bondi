import React, { useMemo, useState } from "react";
import { Card } from "../UI/Card";
import { DataNotice, Loading } from "../UI/DataNotice";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import { PRECIOS_CACHE_KEY, PRECIOS_TTL_MS, fetchPrecios } from "../../services/indec";
import { TEMAS_FIJOS, TONO, temaPrecios } from "./temas";
import { VerMas } from "./VerMas";

const PRECIOS = { id: "precios", nombre: "Precios" };

export const Indec: React.FC<{ className?: string }> = ({ className = "" }) => {
  const remote = useCachedFetch(PRECIOS_CACHE_KEY, PRECIOS_TTL_MS, fetchPrecios);
  const [elegido, setElegido] = useState(PRECIOS.id);
  const [abierto, setAbierto] = useState(false);

  const temas = useMemo(
    () => (remote.data ? [temaPrecios(remote.data), ...TEMAS_FIJOS] : TEMAS_FIJOS),
    [remote.data],
  );
  const posicion = temas.findIndex((t) => t.id === elegido);
  const tema = temas[posicion];
  const [principal, ...otros] = tema?.datos ?? [];

  return (
    <div className={className}>
      <Card title="Datos del INDEC" icon="📊">
        <div className="mb-4 mt-3 flex flex-wrap gap-2" role="group" aria-label="Temas">
          {[PRECIOS, ...TEMAS_FIJOS].map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={t.id === elegido}
              onClick={() => setElegido(t.id)}
              className={`min-h-[44px] rounded-full border px-3.5 text-sm font-semibold transition ${
                t.id === elegido
                  ? "border-emerald-400 bg-emerald-400 text-gray-900"
                  : "border-gray-600 text-gray-200 hover:bg-tinta/5"
              }`}
            >
              {t.nombre}
            </button>
          ))}
        </div>

        {elegido === PRECIOS.id && remote.failed && (
          <DataNotice showingCached={!!remote.data} savedAt={remote.savedAt} onRetry={remote.retry} />
        )}
        {!tema && !remote.failed && <Loading />}

        {tema && (
          <>
            <p className="text-base text-gray-300">
              {principal.nombre} · {tema.periodo}
            </p>
            <p
              className={`whitespace-nowrap font-extrabold leading-tight tabular-nums ${principal.valor.length > 7 ? "text-[2.5rem]" : "text-6xl"}`}
            >
              {principal.valor}
            </p>
            <p className={`mt-2 text-pretty rounded-xl px-3.5 py-3 text-lg font-semibold leading-snug ${TONO[principal.tono]}`}>
              {principal.nota}
            </p>
            <ul className="mt-1 divide-y divide-gray-700">
              {otros.map((d) => (
                <li key={d.nombre} className="flex items-center justify-between gap-3 py-2.5 text-base">
                  <span>{d.nombre}</span>
                  <span className={`whitespace-nowrap rounded-lg px-2 py-0.5 font-bold tabular-nums ${TONO[d.tono]}`}>
                    {d.valor}
                  </span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setAbierto(true)}
              aria-haspopup="dialog"
              className="mt-3 min-h-[48px] w-full rounded-xl bg-emerald-400 px-3 font-bold text-gray-900 hover:bg-emerald-300"
            >
              Ver más
            </button>
          </>
        )}
        <p className="mt-3 text-center text-xs text-gray-400">
          {tema && `${tema.cobertura} · `}Fuente: INDEC
        </p>
      </Card>

      {abierto && tema && (
        <VerMas
          tema={tema}
          siguiente={temas[(posicion + 1) % temas.length]}
          precios={remote.data}
          onTema={setElegido}
          onCerrar={() => setAbierto(false)}
        />
      )}
    </div>
  );
};
