// src/services/dolar.ts
// Cotizaciones desde DolarAPI (https://dolarapi.com), pública y sin clave.
import { getJson } from "../hooks/useCachedFetch";

type DolarApiItem = {
  casa: string;
  nombre: string;
  compra: number | null;
  venta: number | null;
  fechaActualizacion: string;
};

export type DolarName = "Blue" | "Oficial" | "MEP" | "Tarjeta";

export type DolarRate = {
  name: DolarName;
  buy: number | null;
  sell: number;
  updatedAt: string;
  changePct?: number;
};

const BASE = "https://dolarapi.com/v1/dolares";

export const DOLAR_CACHE_KEY = "dolar@v2";
export const DOLAR_TTL_MS = 5 * 60_000;

const toRate = (name: DolarName, d: DolarApiItem): DolarRate => {
  if (typeof d.venta !== "number") {
    throw new Error(`Respuesta inesperada de DolarAPI (${name})`);
  }
  return {
    name,
    buy: typeof d.compra === "number" ? d.compra : null,
    sell: d.venta,
    updatedAt: d.fechaActualizacion,
  };
};

export async function fetchDolar(signal: AbortSignal): Promise<DolarRate[]> {
  const [blue, oficial] = await Promise.all([
    getJson<DolarApiItem>(`${BASE}/blue`, signal),
    getJson<DolarApiItem>(`${BASE}/oficial`, signal),
  ]);

  const extras = await Promise.allSettled([
    getJson<DolarApiItem>(`${BASE}/bolsa`, signal).then((d) =>
      toRate("MEP", d),
    ),
    getJson<DolarApiItem>(`${BASE}/tarjeta`, signal).then((d) =>
      toRate("Tarjeta", d),
    ),
  ]);

  return [
    toRate("Blue", blue),
    toRate("Oficial", oficial),
    ...extras.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])),
  ];
}

const HISTORIAL_KEY = "meeb:dolar-historial";
type Historial = Partial<Record<DolarName, Record<string, number>>>;

const diaLocal = (iso: string): string | null => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

export function conVariacion(rates: DolarRate[]): DolarRate[] {
  let historial: Historial = {};
  try {
    historial = JSON.parse(localStorage.getItem(HISTORIAL_KEY) ?? "{}");
  } catch {
    historial = {};
  }

  const resultado = rates.map((r) => {
    const dia = diaLocal(r.updatedAt);
    if (!dia) return r;

    const porDia = { ...(historial[r.name] ?? {}), [dia]: r.sell };
    const dias = Object.keys(porDia).sort();
    // Guardamos solo los últimos 7 días
    historial[r.name] = Object.fromEntries(
      dias.slice(-7).map((d) => [d, porDia[d]]),
    );

    const anterior = dias.filter((d) => d < dia).at(-1);
    if (!anterior) return r;
    const prev = porDia[anterior];
    return { ...r, changePct: ((r.sell - prev) / prev) * 100 };
  });

  try {
    localStorage.setItem(HISTORIAL_KEY, JSON.stringify(historial));
  } catch {
    // localStorage lleno o bloqueado: seguimos sin variación
  }
  return resultado;
}
