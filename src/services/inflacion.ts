import { getJson } from "../hooks/useCachedFetch";

type ArgentinaDatosIndice = {
  fecha: string;
  valor: number;
};

export type Inflacion = {
  valor: number;
  fecha: string;
};

const URL = "https://api.argentinadatos.com/v1/finanzas/indices/inflacion";

export const INFLACION_CACHE_KEY = "inflacion";
export const INFLACION_TTL_MS = 12 * 60 * 60_000; // 12 horas (sale una vez por mes)

export async function fetchInflacion(signal: AbortSignal): Promise<Inflacion> {
  const items = await getJson<ArgentinaDatosIndice[]>(URL, signal);
  const validos = Array.isArray(items)
    ? items.filter(
        (i) => typeof i.valor === "number" && typeof i.fecha === "string",
      )
    : [];
  const ultimo = [...validos]
    .sort((a, b) => a.fecha.localeCompare(b.fecha))
    .at(-1);
  if (!ultimo)
    throw new Error("Respuesta inesperada de ArgentinaDatos (inflación)");
  return { valor: ultimo.valor, fecha: ultimo.fecha };
}
