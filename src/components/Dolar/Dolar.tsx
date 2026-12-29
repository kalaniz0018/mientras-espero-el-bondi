import React from "react";
import { Card } from "../UI/Card";
import { DataNotice, Loading } from "../UI/DataNotice";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import {
  DOLAR_CACHE_KEY,
  DOLAR_TTL_MS,
  antiguedad,
  fetchDolar,
  type DolarRate,
} from "../../services/dolar";

const formatARS = (n: number) =>
  new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 0,
  }).format(n);

const formatPct = (n: number) =>
  `${Math.abs(n).toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;

const Variacion: React.FC<{ rate: DolarRate; className?: string }> = ({
  rate,
  className = "",
}) => {
  const { changePct: value, changeDay } = rate;
  if (value == null) return null;
  const v = Math.round(value * 100) / 100;
  const color =
    v > 0 ? "text-green-400" : v < 0 ? "text-red-400" : "text-gray-400";
  const icon = v > 0 ? "▲" : "▼";
  const cuando = changeDay ? antiguedad(changeDay) : "";
  return (
    <span
      className={`font-semibold tabular-nums ${color} ${className}`}
      title="Último cambio de precio"
    >
      {icon} {formatPct(v)}
      {cuando && <span className="font-normal text-gray-400"> · {cuando}</span>}
    </span>
  );
};

const Precio: React.FC<{
  label: string;
  value: number | null;
  chico?: boolean;
}> = ({ label, value, chico }) => (
  <div className="min-w-0 text-center">
    <div
      className={chico ? "text-[0.75rem] text-gray-400" : "text-xs text-gray-400"}
    >
      {label}
    </div>
    <div
      className={
        chico
          ? "whitespace-nowrap text-[length:min(0.875rem,4.6cqi)] font-semibold tabular-nums text-gray-300"
          : "whitespace-nowrap font-bold tabular-nums leading-tight text-[length:clamp(13.6px,5.4cqi,1.5rem)]"
      }
    >
      {value == null ? "–" : formatARS(value)}
    </div>
  </div>
);

const chipColor: Record<string, string> = {
  Blue: "bg-blue-500/15 text-blue-400",
  Oficial: "bg-green-500/15 text-green-400",
};

const Principal: React.FC<{ rate: DolarRate; className?: string }> = ({
  rate,
  className = "",
}) => (
  <div className={`flex flex-col items-center ${className}`}>
    <div className="flex items-center justify-center gap-1">
      <span
        className={`rounded-full px-1.5 py-0.5 text-[length:min(0.8125rem,3.7cqi)] font-semibold ${chipColor[rate.name]}`}
      >
        {rate.name}
      </span>
      <Variacion rate={rate} className="whitespace-nowrap text-[length:min(0.8125rem,3.7cqi)]" />
    </div>
    <div className="mt-2 grid w-full grid-cols-2 gap-1">
      <Precio label="Compra" value={rate.buy} />
      <Precio label="Venta" value={rate.sell} />
    </div>
  </div>
);

const Secundario: React.FC<{
  rate: DolarRate;
  soloVenta?: boolean;
  className?: string;
}> = ({ rate, soloVenta, className = "" }) => (
  <div className={`flex flex-col items-center ${className}`}>
    <div className="flex items-center justify-center gap-1">
      <span className="rounded-full bg-gray-700/60 px-1.5 py-0.5 text-[length:min(0.8125rem,3.7cqi)] font-semibold text-gray-300">
        {rate.name}
      </span>
      <Variacion rate={rate} className="whitespace-nowrap text-[length:min(0.8125rem,3.7cqi)]" />
    </div>
    <div
      className={`mt-1.5 grid w-full gap-1 ${soloVenta ? "grid-cols-1" : "grid-cols-2"}`}
    >
      {!soloVenta && <Precio label="Compra" value={rate.buy} chico />}
      <Precio label="Venta" value={rate.sell} chico />
    </div>
  </div>
);

export const Dolar: React.FC<{ className?: string }> = ({ className = "" }) => {
  const remote = useCachedFetch(DOLAR_CACHE_KEY, DOLAR_TTL_MS, fetchDolar);
  const data = remote.data ?? [];

  const lastUpdate = data
    .map((r) => r.updatedAt)
    .filter(Boolean)
    .sort()
    .at(-1);
  const updatedText = lastUpdate
    ? `Actualizado ${new Date(lastUpdate).toLocaleString("es-AR", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })} · DolarAPI`
    : undefined;

  const blue = data.find((r) => r.name === "Blue");
  const oficial = data.find((r) => r.name === "Oficial");
  const mep = data.find((r) => r.name === "MEP");
  const tarjeta = data.find((r) => r.name === "Tarjeta");

  const brecha =
    blue && oficial
      ? Math.round(((blue.sell - oficial.sell) / oficial.sell) * 100)
      : null;

  return (
    <div className={className}>
      <Card title="Cotización del Dólar" icon="💵">
        {remote.failed && (
          <DataNotice
            showingCached={!!remote.data}
            savedAt={remote.savedAt}
            onRetry={remote.retry}
          />
        )}
        {!remote.data && !remote.failed && <Loading />}

        {updatedText && (
          <p className="mb-3 text-xs text-gray-400">{updatedText}</p>
        )}

        {blue && oficial && (
          <>
            <div className="grid grid-cols-2 divide-x divide-gray-700 [container-type:inline-size]">
              <Principal rate={blue} className="pr-2" />
              <Principal rate={oficial} className="pl-2" />
            </div>
            {brecha != null && (
              <p className="mt-2 text-center text-xs text-gray-400">
                Brecha Blue vs Oficial: {brecha}%
              </p>
            )}
          </>
        )}

        {(mep || tarjeta) && (
          <div className="mt-3 grid grid-cols-2 divide-x divide-gray-700 border-t border-gray-700 pt-3 [container-type:inline-size]">
            {mep ? <Secundario rate={mep} className="pr-2" /> : <div />}
            {tarjeta ? (
              <Secundario rate={tarjeta} soloVenta className="pl-2" />
            ) : (
              <div />
            )}
          </div>
        )}
      </Card>
    </div>
  );
};
