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
const HISTORICO = "https://api.argentinadatos.com/v1/cotizaciones/dolares";

export const DOLAR_CACHE_KEY = "dolar@v3";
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

const CASA: Record<DolarName, string> = {
  Blue: "blue",
  Oficial: "oficial",
  MEP: "bolsa",
  Tarjeta: "tarjeta",
};

type HistoricoItem = { venta: number | null; fecha: string };

const diaBuenosAires = (iso: string): string | null => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
  });
};

const restarDias = (dia: string, n: number): string => {
  const [y, m, d] = dia.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10);
};

async function ventaAnterior(
  name: DolarName,
  dia: string,
  signal: AbortSignal,
): Promise<number | null> {
  for (let n = 1; n <= 4; n++) {
    const fecha = restarDias(dia, n);
    try {
      const item = await getJson<HistoricoItem>(
        `${HISTORICO}/${CASA[name]}/${fecha.replaceAll("-", "/")}`,
        signal,
      );
      if (typeof item.venta === "number" && item.venta > 0) return item.venta;
    } catch (e) {
      if (signal.aborted) throw e;
    }
  }
  return null;
}

async function conVariacion(
  rate: DolarRate,
  signal: AbortSignal,
): Promise<DolarRate> {
  const dia = diaBuenosAires(rate.updatedAt);
  if (!dia) return rate;
  const prev = await ventaAnterior(rate.name, dia, signal);
  if (prev == null) return rate;
  return { ...rate, changePct: ((rate.sell - prev) / prev) * 100 };
}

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

  const rates = [
    toRate("Blue", blue),
    toRate("Oficial", oficial),
    ...extras.flatMap((r) => (r.status === "fulfilled" ? [r.value] : [])),
  ];

  return Promise.all(rates.map((r) => conVariacion(r, signal)));
}
