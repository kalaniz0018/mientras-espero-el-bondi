import React from "react";
import { Card } from "../UI/Card";
import { DataNotice, Loading } from "../UI/DataNotice";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import {
  INFLACION_CACHE_KEY,
  INFLACION_TTL_MS,
  fetchInflacion,
  type MesInflacion,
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

const numero = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 1 });

// Que suba es mala noticia: rojo. Que baje: verde.
const Cambio: React.FC<{ actual: MesInflacion; anterior: MesInflacion }> = ({ actual, anterior }) => {
  const puntos = Math.round((actual.valor - anterior.valor) * 10) / 10;
  if (puntos === 0)
    return <p className="text-sm text-gray-300">Igual que en {nombreMes(anterior.fecha)}</p>;
  const subio = puntos > 0;
  return (
    <p className={`text-sm font-semibold ${subio ? "text-red-400" : "text-emerald-400"}`}>
      {subio ? "▲ Subió" : "▼ Bajó"} {numero(Math.abs(puntos))}{" "}
      {Math.abs(puntos) === 1 ? "punto" : "puntos"} respecto de {nombreMes(anterior.fecha)}
    </p>
  );
};

const Linea: React.FC<{ meses: MesInflacion[] }> = ({ meses }) => {
  const valores = meses.map((m) => m.valor);
  const min = Math.min(...valores);
  const rango = Math.max(...valores) - min;
  const x = (i: number) => 25 + i * (250 / Math.max(1, meses.length - 1));
  const y = (v: number) => (rango ? 48 - ((v - min) / rango) * 28 : 34);
  return (
    <svg
      viewBox="0 0 300 70"
      className="mt-3 w-full text-gray-400"
      role="img"
      aria-label={`Inflación de los últimos meses: ${meses.map((m) => `${nombreMes(m.fecha)} ${numero(m.valor)}%`).join(", ")}`}
    >
      <polyline
        points={meses.map((m, i) => `${x(i)},${y(m.valor)}`).join(" ")}
        fill="none"
        className="stroke-emerald-400"
        strokeWidth="2"
      />
      {meses.map((m, i) => (
        <g key={m.fecha} fill="currentColor" fontSize="13" textAnchor="middle">
          <circle cx={x(i)} cy={y(m.valor)} r="3" className="fill-emerald-400" />
          <text x={x(i)} y={y(m.valor) - 8}>{numero(m.valor)}</text>
          <text x={x(i)} y="66">{nombreMes(m.fecha).slice(0, 3)}</text>
        </g>
      ))}
    </svg>
  );
};

export const Inflacion: React.FC<{ className?: string }> = ({
  className = "",
}) => {
  const remote = useCachedFetch(
    INFLACION_CACHE_KEY,
    INFLACION_TTL_MS,
    fetchInflacion,
  );
  const dato = remote.data;
  const ultimo = dato?.meses.at(-1);
  const anterior = dato?.meses.at(-2);

  return (
    <div className={className}>
      <Card title="Inflación" icon="📈">
        {remote.failed && (
          <DataNotice
            showingCached={!!dato}
            savedAt={remote.savedAt}
            onRetry={remote.retry}
          />
        )}
        {!dato && !remote.failed && <Loading />}

        {dato && ultimo && (
          <>
            <p className="mt-1 text-xs text-gray-400">
              Inflación del último mes
            </p>
            <p className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold tabular-nums">
                {numero(ultimo.valor)}%
              </span>
              <span className="text-sm text-gray-400">
                {nombreMes(ultimo.fecha)}
              </span>
            </p>
            {anterior && <Cambio actual={ultimo} anterior={anterior} />}
            {dato.interanual !== undefined && (
              <p className="mt-2 text-sm text-gray-300">
                En los últimos 12 meses: <span className="font-bold">{numero(dato.interanual)}%</span>
              </p>
            )}
            <Linea meses={dato.meses} />
          </>
        )}

        <p className="mt-3 text-center text-xs text-gray-400">Fuente: INDEC</p>
      </Card>
    </div>
  );
};
