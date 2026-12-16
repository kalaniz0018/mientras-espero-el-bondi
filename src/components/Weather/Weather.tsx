// src/components/Weather/Weather.tsx
import React from "react";
import { Card } from "../UI/Card";
import { normalizeWeather } from "./WeatherLogic";
import { pickWeatherIcon } from "./WeatherIcons";
import { ConsejoClima } from "./ConsejoClima";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import {
  CLIMA_CACHE_KEY,
  CLIMA_TTL_MS,
  fetchClima,
} from "../../services/clima";
import { DataNotice, Loading } from "../UI/DataNotice";

type WeatherProps = { className?: string };

export const Weather: React.FC<WeatherProps> = ({ className = "" }) => {
  const {
    data: raw,
    failed,
    savedAt,
    retry,
  } = useCachedFetch(CLIMA_CACHE_KEY, CLIMA_TTL_MS, fetchClima);

  if (!raw) {
    return (
      <div className={className}>
        <Card title="Clima" icon="🌡️">
          {failed ? (
            <DataNotice showingCached={false} savedAt={null} onRetry={retry} />
          ) : (
            <Loading />
          )}
        </Card>
      </div>
    );
  }

  const data = normalizeWeather(raw);
  const icon = pickWeatherIcon(data.condition);

  return (
    <div className={className}>
      <Card title="Clima" icon={icon}>
        {failed && (
          <DataNotice showingCached savedAt={savedAt} onRetry={retry} />
        )}
        {/* Ubicación */}
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-semibold">{data.location}</span>
        </div>

        {/* Temp principal */}
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-3xl font-extrabold leading-none">
            {Math.round(data.temperature)}°C
          </span>
          {data.feelsLike !== undefined && (
            <span className="text-xs text-gray-500 dark:text-gray-400">
              (sensación {Math.round(data.feelsLike)}°C)
            </span>
          )}
        </div>

        {/* Condición como pill */}
        <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-100 mb-2">
          {data.condition}
        </div>
        <ConsejoClima horas={data.hours} />
        {/* Pronóstico en chips */}
        {/* Pronóstico: mañana / tarde / noche, uno por línea */}
        {data.forecast && data.forecast.length > 0 && (
          <div className="flex flex-col gap-2 mb-2">
            {data.forecast.map((f, idx) => {
              // Mostrar POP solo si existe y es relevante
              const hasPop = typeof f.pop === "number" && !Number.isNaN(f.pop);
              const showPop = hasPop && f.pop! >= 25; // umbral suave: 25%
              return (
                <div
                  key={idx}
                  className="w-fit px-2 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 text-xs"
                >
                  <span className="font-semibold capitalize">{f.period}</span>
                  <span className="mx-1">•</span>
                  <span>
                    {Math.round(f.min)}°–{Math.round(f.max)}°
                  </span>
                  {showPop && (
                    <>
                      <span className="mx-1">•</span>
                      {/* texto neutral: precip. (no “lluvia” fijo) */}
                      <span>{Math.round(f.pop!)}% precip.</span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
        <p className="text-[11px] text-gray-400 dark:text-gray-500">
          Datos: Open-Meteo
        </p>
      </Card>
    </div>
  );
};

export default Weather;
