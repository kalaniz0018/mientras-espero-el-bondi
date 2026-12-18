import React, { useEffect, useState } from "react";
import { Card } from "../UI/Card";
import { DataNotice, Loading } from "../UI/DataNotice";
import { useEstadoViaje, useFavoritosViaje } from "../../hooks/useMiViaje";
import { nombreFavorito, type EstadoLinea } from "../../services/transporte";
import { AgregarViaje } from "./AgregarViaje";
import {
  IconoAviso,
  IconoCheck,
  IconoCruz,
  IconoLapiz,
  IconoRuta,
  IconoTipo,
} from "./Iconos";

const hayProblema = (e: EstadoLinea | undefined) =>
  e?.tipo === "demora" || e?.tipo === "cortado";

const haceCuanto = (ms: number, ahora: number) => {
  const min = Math.max(0, Math.floor((ahora - ms) / 60_000));
  if (min === 0) return "Actualizado recién";
  if (min === 1) return "Actualizado hace 1 min";
  return `Actualizado hace ${min} min`;
};

const Estado: React.FC<{ estado?: EstadoLinea }> = ({ estado }) => {
  if (!estado || estado.tipo === "normal") return null;
  if (estado.tipo === "llega")
    return (
      <span className="shrink-0 text-base font-bold tabular-nums text-white">
        {estado.minutos <= 1 ? "Llega ya" : `Llega en ${estado.minutos} min`}
      </span>
    );
  if (estado.tipo === "demora")
    return (
      <span className="flex shrink-0 items-center gap-1.5 text-base font-semibold text-amber-300">
        <IconoAviso className="h-5 w-5" />
        Demora
      </span>
    );
  return (
    <span className="flex shrink-0 items-center gap-1.5 text-base font-semibold text-red-400">
      <IconoCruz className="h-5 w-5" />
      Cortado
    </span>
  );
};

export const MiViaje: React.FC<{ className?: string }> = ({ className = "" }) => {
  const { favoritos, guardar } = useFavoritosViaje();
  const { estado, fallo, reintentar } = useEstadoViaje(favoritos);
  const [abierto, setAbierto] = useState(false);
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    const t = window.setInterval(() => setAhora(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  const vacio = favoritos.length === 0;
  const problema =
    !!estado &&
    (!!estado.aviso ||
      favoritos.some((f) => hayProblema(estado.porFavorito[f.id])));

  const editar = vacio ? null : (
    <button
      type="button"
      onClick={() => setAbierto(true)}
      className="-mr-2 flex min-h-[44px] items-center gap-1.5 rounded-lg px-2 text-base font-semibold text-emerald-400 hover:bg-white/5"
    >
      <IconoLapiz className="h-5 w-5" />
      Editar
    </button>
  );

  return (
    <div className={className}>
      <Card
        title="Mi viaje"
        icon={<IconoRuta className="h-7 w-7 text-emerald-400" />}
        accion={editar}
      >
        {vacio ? (
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <p className="text-base text-gray-300">
              Agregá un subte, colectivo o tren.
            </p>
            <button
              type="button"
              onClick={() => setAbierto(true)}
              className="min-h-[48px] rounded-xl bg-emerald-400 px-6 text-lg font-bold text-gray-900 hover:bg-emerald-300"
            >
              + Agregar
            </button>
          </div>
        ) : (
          <>
            {fallo && (
              <DataNotice
                showingCached={!!estado}
                savedAt={estado?.actualizado ?? null}
                onRetry={reintentar}
              />
            )}
            {!estado && !fallo && <Loading />}

            {estado && (
              <div role="status" className="mt-2">
                {estado.aviso ? (
                  <p className="flex items-center gap-2 rounded-xl bg-amber-400 px-3 py-2.5 text-base font-bold text-gray-900">
                    <IconoAviso className="h-6 w-6 shrink-0" />
                    {estado.aviso}
                  </p>
                ) : (
                  !problema && (
                    <p className="flex items-center gap-2 rounded-xl bg-emerald-900/70 px-3 py-2.5 text-base font-bold text-white">
                      <IconoCheck className="h-6 w-6 shrink-0 text-emerald-400" />
                      Todo normal
                    </p>
                  )
                )}
              </div>
            )}

            <ul className="mt-2 border-y border-gray-700">
              {favoritos.map((f) => (
                <li
                  key={f.id}
                  className="flex min-h-[56px] items-center gap-3 border-b border-gray-700 last:border-0"
                >
                  <IconoTipo tipo={f.tipo} className="h-7 w-7 shrink-0 text-gray-300" />
                  <span className="min-w-0 flex-1 truncate text-base font-semibold">
                    {nombreFavorito(f)}
                  </span>
                  <Estado estado={estado?.porFavorito[f.id]} />
                </li>
              ))}
            </ul>

            {estado && (
              <p className="mt-3 text-sm text-gray-400">
                {haceCuanto(estado.actualizado, ahora)} · Datos de ejemplo
              </p>
            )}
          </>
        )}
      </Card>

      {abierto && (
        <AgregarViaje
          favoritos={favoritos}
          onCerrar={() => setAbierto(false)}
          onGuardar={(lista) => {
            guardar(lista);
            setAbierto(false);
          }}
        />
      )}
    </div>
  );
};
