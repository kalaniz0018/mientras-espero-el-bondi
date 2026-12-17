import React, { useEffect } from "react";
import { Card } from "../UI/Card";
import { DataNotice } from "../UI/DataNotice";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import { hoyEnArgentina } from "../NextFeriado/FeriadoDate";
import {
  EFEMERIDES_CACHE_PREFIX,
  EFEMERIDES_TTL_MS,
  borrarEfemeridesViejas,
  fetchEfemerides,
  formatearAnio,
  haceCuanto,
  type Efemeride,
} from "../../services/efemerides";

type EfemeridesProps = { className?: string };

const claveDelDia = (d: Date) =>
  `${EFEMERIDES_CACHE_PREFIX}${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const Punto: React.FC<{ apagado?: boolean }> = ({ apagado }) => (
  <span
    aria-hidden="true"
    className={`absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white dark:ring-gray-800 ${
      apagado ? "bg-gray-300 dark:bg-gray-600" : "bg-emerald-500 dark:bg-emerald-400"
    }`}
  />
);

const Hecho: React.FC<{ item: Efemeride; hoy: Date }> = ({ item, hoy }) => (
  <li className="relative flex items-start gap-1 pl-4 pb-3 last:pb-0">
    <Punto />
    <div className="min-w-0 flex-1">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
        <span className="text-sm font-bold tabular-nums text-gray-900 dark:text-gray-100">
          {formatearAnio(item.year)}
        </span>
        <span className="text-gray-500 dark:text-gray-400">{haceCuanto(item.year, hoy)}</span>
        <span className="rounded-full bg-gray-100 px-1.5 py-px text-[0.6875rem] text-gray-600 dark:bg-gray-700/60 dark:text-gray-300">
          {item.categoria}
        </span>
      </p>
      <p className="mt-0.5 min-h-[2.75em] text-sm leading-snug text-gray-700 line-clamp-3 dark:text-gray-200">
        {item.text}
      </p>
    </div>
    {item.link && (
      <a
        href={item.link}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Leer en Wikipedia: ${item.text}`}
        className="group -mr-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
      >
        <span
          aria-hidden="true"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-sm font-bold text-emerald-700 transition group-hover:bg-emerald-100 dark:bg-emerald-400/15 dark:text-emerald-300 dark:group-hover:bg-emerald-400/25"
        >
                    &#8599;&#xFE0E;
        </span>
      </a>
    )}
  </li>
);

const HechoVacio: React.FC<{ animado: boolean }> = ({ animado }) => (
  <li className={`relative pl-4 pb-3 last:pb-0 ${animado ? "motion-safe:animate-pulse" : ""}`}>
    <Punto apagado />
    <div className="flex h-5 items-center gap-2">
      <span className="h-3.5 w-10 rounded bg-gray-200 dark:bg-gray-700" />
      <span className="h-3 w-16 rounded bg-gray-200 dark:bg-gray-700/70" />
    </div>
    <div className="mt-0.5 flex h-[2.75em] flex-col justify-center gap-2 text-sm">
      <span className="h-3 w-11/12 rounded bg-gray-200 dark:bg-gray-700/70" />
      <span className="h-3 w-2/3 rounded bg-gray-200 dark:bg-gray-700/70" />
    </div>
  </li>
);

export const Efemerides: React.FC<EfemeridesProps> = ({ className = "" }) => {
  const hoy = hoyEnArgentina();
  const clave = claveDelDia(hoy);

  const { data, failed, savedAt, retry } = useCachedFetch(clave, EFEMERIDES_TTL_MS, (signal) =>
    fetchEfemerides(hoy, signal)
  );

  useEffect(() => {
    borrarEfemeridesViejas(clave);
  }, [clave]);

  const items = data ?? [];
  const sinDatos = data === null;

  return (
    <div className={className}>
      <Card title="Efemérides" icon="📚">
        {failed && <DataNotice showingCached={!sinDatos} savedAt={savedAt} onRetry={retry} />}
        <ol className="relative ml-1.5 mt-2 border-l border-gray-200 dark:border-gray-700">
          {sinDatos ? (
            [0, 1, 2].map((i) => <HechoVacio key={i} animado={!failed} />)
          ) : items.length === 0 ? (
            <li className="relative pl-4 text-sm text-gray-500 dark:text-gray-400">
              <Punto apagado />
              Hoy no encontramos efemérides para mostrar.
            </li>
          ) : (
            items.map((item) => <Hecho key={`${item.year}-${item.text}`} item={item} hoy={hoy} />)
          )}
        </ol>
      </Card>
    </div>
  );
};
