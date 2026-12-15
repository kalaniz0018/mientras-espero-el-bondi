// src/services/dolar.ts
// Cotizaciones desde DolarAPI (https://dolarapi.com), pública y sin clave.
import { getJson } from "../hooks/useCachedFetch";

type DolarApiItem = {
  casa: string;
  nombre: string;
  compra: number;
  venta: number;
  fechaActualizacion: string;
};

export type DolarRate = {
  name: "Blue" | "Oficial";
  buy: number;
  sell: number;
  updatedAt: string; // ISO
};

const BASE = "https://dolarapi.com/v1/dolares";

export const DOLAR_CACHE_KEY = "dolar";
export const DOLAR_TTL_MS = 5 * 60_000; // 5 minutos

export async function fetchDolar(signal: AbortSignal): Promise<DolarRate[]> {
  const [blue, oficial] = await Promise.all([
    getJson<DolarApiItem>(`${BASE}/blue`, signal),
    getJson<DolarApiItem>(`${BASE}/oficial`, signal),
  ]);

  const toRate = (name: DolarRate["name"], d: DolarApiItem): DolarRate => {
    if (typeof d.compra !== "number" || typeof d.venta !== "number") {
      throw new Error(`Respuesta inesperada de DolarAPI (${name})`);
    }
    return { name, buy: d.compra, sell: d.venta, updatedAt: d.fechaActualizacion };
  };

  return [toRate("Blue", blue), toRate("Oficial", oficial)];
}
