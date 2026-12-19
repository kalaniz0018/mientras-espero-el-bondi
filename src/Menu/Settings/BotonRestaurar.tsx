import React from "react";
import { useRestaurar } from "./guardado";

type Props = {
  texto: string;
  restaurando: string;
  listo: string;
  onRestaurar: () => void;
  className?: string;
};

export const BotonRestaurar: React.FC<Props> = ({ texto, restaurando, listo, onRestaurar, className = "" }) => {
  const { fase, correr } = useRestaurar();
  return (
    <button
      type="button"
      onClick={() => correr(onRestaurar)}
      disabled={fase !== "normal"}
      aria-live="polite"
      className={`min-h-[44px] w-full rounded-md text-sm font-medium transition disabled:cursor-default ${
        fase === "listo" ? "bg-emerald-800 text-white" : "bg-gray-700 hover:bg-gray-600 disabled:hover:bg-gray-700"
      } ${className}`}
    >
      {fase === "corriendo" ? restaurando : fase === "listo" ? `✓ ${listo}` : texto}
    </button>
  );
};
