import { getJson } from "../hooks/useCachedFetch";

type ArgentinaDatosIndice = {
  fecha: string;
  valor: number;
};

export type MesInflacion = ArgentinaDatosIndice;

export type Inflacion = {
  meses: MesInflacion[]; // los últimos 6, del más viejo al más nuevo
  interanual?: number;
};

const BASE = "https://api.argentinadatos.com/v1/finanzas/indices";

export const INFLACION_CACHE_KEY = "inflacion@v2";
export const INFLACION_TTL_MS = 12 * 60 * 60_000; // 12 horas (sale una vez por mes)

const ordenados = (items: unknown): ArgentinaDatosIndice[] =>
  Array.isArray(items)
    ? (items as ArgentinaDatosIndice[])
        .filter((i) => typeof i.valor === "number" && typeof i.fecha === "string")
        .sort((a, b) => a.fecha.localeCompare(b.fecha))
    : [];

export async function fetchInflacion(signal: AbortSignal): Promise<Inflacion> {
  const [mensual, anual] = await Promise.all([
    getJson<ArgentinaDatosIndice[]>(`${BASE}/inflacion`, signal),
    // Si falla el dato anual, la card igual muestra el mensual.
    getJson<ArgentinaDatosIndice[]>(`${BASE}/inflacionInteranual`, signal).catch(() => []),
  ]);
  const meses = ordenados(mensual).slice(-6);
  const ultimo = meses.at(-1);
  if (!ultimo)
    throw new Error("Respuesta inesperada de ArgentinaDatos (inflación)");
  const interanual = ordenados(anual).find((i) => i.fecha === ultimo.fecha)?.valor;
  return { meses, interanual };
}
