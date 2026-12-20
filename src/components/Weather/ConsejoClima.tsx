import React, { useState } from "react";
import type { HoraClima } from "./WeatherTypes";
import { consejoDelMomento, imagenConsejo, sinCortes } from "./WeatherConsejo";

export const ConsejoClima: React.FC<{ horas?: HoraClima[] }> = ({ horas }) => {
  const consejo = consejoDelMomento(horas);
  const [sinImagen, setSinImagen] = useState<string | null>(null);

  if (!consejo) return null;
  const mostrarImagen = sinImagen !== consejo.id;

  return (
    <div className="flex items-center gap-3 mb-2">
      {mostrarImagen &&
        React.createElement("img", {
          key: consejo.id,
          src: imagenConsejo(consejo.id),
          alt: "",
          width: 48,
          height: 48,
          onError: () => setSinImagen(consejo.id),
          className: "shrink-0 w-12 h-12 object-contain",
        })}
      <div className="min-w-0">
        <p className="text-pretty text-sm font-semibold leading-snug">{sinCortes(consejo.frase)}</p>
        <p className="text-pretty text-xs text-gray-500 dark:text-gray-400">
          {sinCortes(consejo.razon)}
        </p>
      </div>
    </div>
  );
};
