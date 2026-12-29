import React from "react";
import { Card } from "../UI/Card";
import { Escena } from "./Escena";
import { fondoDeEscena, tipoDeEscena } from "./fondoEscena";
import { consejoDelMomento, sinCortes } from "./WeatherConsejo";
import type { WeatherData } from "./WeatherTypes";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import { CLIMA_CACHE_KEY, CLIMA_TTL_MS, fetchClima } from "../../services/clima";
import { DataNotice, Loading } from "../UI/DataNotice";

type WeatherProps = { className?: string };

const Contenido: React.FC<{ data: WeatherData }> = ({ data }) => {
  const tipo = tipoDeEscena(data);
  const consejo = consejoDelMomento(data);

  return (
    <>
      <div
        className="relative min-h-[160px] p-4 text-white"
        style={{ background: fondoDeEscena(tipo, data.isDay, new Date().getHours()) }}
      >
        <Escena tipo={tipo} isDay={data.isDay} />
        <div className="relative [text-shadow:0_1px_6px_rgb(0_0_0/0.45)]">
          <h2 className="text-lg font-bold">Clima</h2>
          <p className="text-sm font-semibold">{data.location}</p>
          <p className="mt-1 text-5xl font-extrabold leading-none tabular-nums">
            {Math.round(data.temperature)}°
          </p>
          {data.feelsLike !== undefined && (
            <p className="mt-1 text-sm">sensación {Math.round(data.feelsLike)}°</p>
          )}
          <p className="sr-only">{data.condition}</p>
        </div>
      </div>

      <div className="p-4">
        {consejo && (
          <>
            <p className="text-pretty text-lg font-bold leading-snug">{sinCortes(consejo.frase)}</p>
            {consejo.viene && (
              <p className="mt-1 text-pretty text-base leading-snug">{sinCortes(consejo.viene)}</p>
            )}
            <p className="mt-1 text-pretty text-sm text-gray-300">{sinCortes(consejo.consejo)}</p>
            <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-gray-700 pt-3 text-sm">
              {consejo.evolucion.map((e) => (
                <li key={e.hora} className="whitespace-nowrap">
                  <span className="font-bold text-emerald-400">{e.hora} hs</span> {e.texto}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </>
  );
};

export const Weather: React.FC<WeatherProps> = ({ className = "" }) => {
  const { data, failed, savedAt, retry } = useCachedFetch(CLIMA_CACHE_KEY, CLIMA_TTL_MS, fetchClima);

  if (!data) {
    return (
      <div className={className}>
        <Card title="Clima">
          {failed ? (
            <DataNotice showingCached={false} savedAt={null} onRetry={retry} />
          ) : (
            <Loading />
          )}
        </Card>
      </div>
    );
  }

  return (
    <div className={className}>
      <section aria-label="Clima" className="overflow-hidden rounded-xl bg-gray-800 text-tinta shadow claro:ring-1 claro:ring-gray-700">
        {failed && (
          <div className="p-4 pb-0">
            <DataNotice showingCached savedAt={savedAt} onRetry={retry} />
          </div>
        )}
        <Contenido data={data} />
      </section>
    </div>
  );
};

export default Weather;
