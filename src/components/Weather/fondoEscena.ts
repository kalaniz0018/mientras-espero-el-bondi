import type { WeatherData } from "./WeatherTypes";

export type Tipo = "tormenta" | "lluvia" | "niebla" | "viento" | "frio" | "nublado" | "parcial" | "despejado";

export const tipoDeEscena = ({ code, gust, temperature }: WeatherData): Tipo => {
  if (code >= 95) return "tormenta";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "lluvia";
  if (code === 45 || code === 48) return "niebla";
  if ((gust ?? 0) >= 50) return "viento";
  if (temperature <= 10) return "frio";
  if (code === 3) return "nublado";
  if (code === 1 || code === 2) return "parcial";
  return "despejado";
};

export const fondoDeEscena = (tipo: Tipo, isDay: boolean, hora: number): string => {
  if (tipo === "tormenta") return "linear-gradient(160deg,#141c33,#27345a)";
  if (tipo === "lluvia") return "linear-gradient(160deg,#1a2a47,#35507a)";
  if (!isDay) return "linear-gradient(160deg,#0b1030,#24305e)";
  if (tipo === "niebla" || tipo === "nublado") return "linear-gradient(160deg,#35465f,#66798f)";
  if (tipo === "frio") return "linear-gradient(160deg,#1e4a6e,#6d9cbd)";
  if (hora >= 17) return "linear-gradient(165deg,#0d3b75 35%,#3f6fa8 65%,#e9906a)";
  return "linear-gradient(160deg,#0f4c8a,#3d8fd1)";
};
