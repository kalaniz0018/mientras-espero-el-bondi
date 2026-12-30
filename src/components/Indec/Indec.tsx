import React, { useMemo, useState } from "react";
import { Card } from "../UI/Card";
import { DataNotice, Loading } from "../UI/DataNotice";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import { INDEC_CACHE_KEY, INDEC_TTL_MS, fetchIndec } from "../../services/indec";
import { TEMAS, armarTemas } from "./temas";
import { TONO } from "./tipos";
import { VerMas } from "./VerMas";

const FILAS_EN_CARD = 4;

export const Indec: React.FC<{ className?: string }> = ({ className = "" }) => {
  const remote = useCachedFetch(INDEC_CACHE_KEY, INDEC_TTL_MS, fetchIndec);
  const [elegido, setElegido] = useState(TEMAS[0].id);
  const [abierto, setAbierto] = useState(false);

  const temas = useMemo(() => (remote.data ? armarTemas(remote.data) : []), [remote.data]);
  const posicion = temas.findIndex((t) => t.id === elegido);
  const tema = temas[posicion];
  const [principal, ...otros] = tema?.datos ?? [];
  const enCard = otros.slice(0, FILAS_EN_CARD);
  const fuentes = tema && [...new Set([tema.fuente, ...enCard.map((d) => d.fuente ?? tema.fuente)])];

  return (
    <div className={className}>
      <Card title="Datos del INDEC y la UCA" icon="📊">
        <div className="mb-4 mt-3 flex flex-wrap gap-2" role="group" aria-label="Temas">
          {TEMAS.map((t) => (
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

        {remote.failed && (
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
              {enCard.map((d) => (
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
          {tema && `${tema.cobertura} · `}{fuentes && fuentes.length > 1 ? "Fuentes" : "Fuente"}: {fuentes?.join(" · ") ?? "INDEC"}
        </p>
      </Card>

      {abierto && tema && remote.data && (
        <VerMas
          tema={tema}
          siguiente={temas[(posicion + 1) % temas.length]}
          datos={remote.data}
          onTema={setElegido}
          onCerrar={() => setAbierto(false)}
        />
      )}
    </div>
  );
};
