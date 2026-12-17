import React, { useState } from "react";
import { Card } from "../UI/Card";
import { useCachedFetch } from "../../hooks/useCachedFetch";
import {
  FERIADOS_CACHE_KEY,
  FERIADOS_TTL_MS,
  fetchFeriados,
} from "../../services/feriados";
import { DataNotice, Loading } from "../UI/DataNotice";
import { getNextFeriadoData, sumarFinDeAnio } from "./FeriadoLogic";
import { formatLargo, hoyEnArgentina } from "./FeriadoDate";
import {
  etapaFeriado,
  fraseFeriado,
  imagenFeriado,
  temaFeriado,
  type Etapa,
  type TemaFeriado,
} from "./FeriadoTemas";
import "./NextFeriado.css";

type NextFeriadoProps = {
  className?: string;
};

const TAMANIO: Record<Etapa, string> = {
  lejos: "w-11 h-11 text-4xl",
  cerca: "w-12 h-12 text-[2.6rem]",
  casi: "w-14 h-14 text-5xl",
  hoy: "w-14 h-14 text-5xl",
};

const CONFETI = [
  {
    top: "0%",
    left: "0%",
    color: "bg-emerald-300",
    size: "w-1.5 h-1.5",
    delay: "0s",
  },
  {
    top: "78%",
    left: "3%",
    color: "bg-sky-300",
    size: "w-1 h-1",
    delay: "0.6s",
  },
  {
    top: "-6%",
    left: "12%",
    color: "bg-gray-300 dark:bg-white",
    size: "w-1 h-1",
    delay: "1.2s",
  },
  {
    top: "96%",
    left: "11%",
    color: "bg-emerald-300",
    size: "w-1 h-1",
    delay: "1.8s",
  },
  {
    top: "0%",
    right: "2%",
    color: "bg-sky-300",
    size: "w-1.5 h-1.5",
    delay: "0.3s",
  },
  {
    top: "82%",
    right: "0%",
    color: "bg-emerald-300",
    size: "w-1 h-1",
    delay: "0.9s",
  },
  {
    top: "18%",
    right: "12%",
    color: "bg-gray-300 dark:bg-white",
    size: "w-1 h-1",
    delay: "1.5s",
  },
  {
    top: "92%",
    right: "10%",
    color: "bg-sky-300",
    size: "w-1 h-1",
    delay: "2.1s",
  },
];

const Ilustracion: React.FC<{ tema: TemaFeriado; etapa: Etapa }> = ({
  tema,
  etapa,
}) => {
  const [sinImagen, setSinImagen] = useState(false);
  const brilla = tema.festivo && etapa !== "lejos";

  return (
    <div
      className={`relative shrink-0 flex items-center justify-center ${TAMANIO[etapa]}`}
    >
      {brilla && (
        <span
          aria-hidden="true"
          className="feriado-brillo absolute -inset-2 rounded-full bg-emerald-400/20 blur-md"
        />
      )}
      {sinImagen ? (
        <span aria-hidden="true" className="relative leading-none">
          {tema.emoji}
        </span>
      ) : (
        <img
          src={imagenFeriado(tema.id)}
          alt=""
          onError={() => setSinImagen(true)}
          className="relative w-full h-full object-contain"
        />
      )}
    </div>
  );
};

export const NextFeriado: React.FC<NextFeriadoProps> = ({ className = "" }) => {
  const today = hoyEnArgentina();

  const {
    data: feriados,
    failed,
    savedAt,
    retry,
  } = useCachedFetch(
    `${FERIADOS_CACHE_KEY}-${today.getFullYear()}`,
    FERIADOS_TTL_MS,
    fetchFeriados,
  );

  const data =
    feriados && feriados.length > 0
      ? getNextFeriadoData(sumarFinDeAnio(feriados, today.getFullYear()), today)
      : null;

  if (!data) {
    return (
      <div className={className}>
        <Card title="Próximo feriado" icon="🗓️">
          {failed ? (
            <DataNotice showingCached={false} savedAt={null} onRetry={retry} />
          ) : (
            <Loading />
          )}
        </Card>
      </div>
    );
  }

  const { next, isOngoing, daysToStart, durationDays } = data;
  const tema = temaFeriado(next.name);
  const etapa = etapaFeriado(daysToStart, isOngoing);
  const frase = fraseFeriado(tema, etapa, daysToStart);
  const conConfeti = tema.festivo && (etapa === "casi" || etapa === "hoy");
  const fecha =
    durationDays > 1
      ? `${formatLargo(next.start)} al ${formatLargo(next.end)}`
      : formatLargo(next.start);

  return (
    <div className={className}>
      <Card title="Próximo feriado" icon="🗓️">
        {failed && (
          <DataNotice showingCached savedAt={savedAt} onRetry={retry} />
        )}

        <div className="relative flex items-center gap-3 mt-2 sm:mt-0">
          {conConfeti && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
            >
              {CONFETI.map((p, i) => (
                <span
                  key={i}
                  className={`feriado-punto absolute rounded-full ${p.color} ${p.size}`}
                  style={{
                    top: p.top,
                    left: p.left,
                    right: p.right,
                    animationDelay: p.delay,
                  }}
                />
              ))}
            </div>
          )}

          <Ilustracion key={tema.id} tema={tema} etapa={etapa} />

          <div className="relative min-w-0 flex-1">
            <p className="font-semibold leading-tight line-clamp-2">
              {next.name}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{fecha}</p>
            <p className="mt-0.5 sm:mt-0 text-sm text-gray-700 dark:text-gray-300">
              {frase}
            </p>
          </div>

          <div className="relative shrink-0 text-center">
            {etapa === "hoy" ? (
              <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
                {tema.festivo ? "¡Hoy!" : "Hoy"}
              </p>
            ) : (
              <>
                <p
                  className={`${
                    etapa === "casi" ? "text-7xl" : "text-6xl"
                  } font-extrabold leading-none tabular-nums text-emerald-600 dark:text-emerald-400`}
                >
                  {daysToStart}
                </p>
                <p className="mt-1 text-sm font-medium text-gray-600 dark:text-gray-300">
                  {daysToStart === 1 ? "día" : "días"}
                </p>
              </>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
};

export default NextFeriado;
