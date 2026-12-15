// src/services/feriados.ts
// Feriados nacionales desde ArgentinaDatos (https://argentinadatos.com), pública y sin clave.
import { getJson } from "../hooks/useCachedFetch";
import type { RawFeriado } from "../components/NextFeriado/FeriadoLogic";

type ArgentinaDatosFeriado = {
  fecha: string; // "YYYY-MM-DD"
  tipo: string; // "inamovible" | "trasladable" | "puente"
  nombre: string;
};

const BASE = "https://api.argentinadatos.com/v1/feriados";

export const FERIADOS_CACHE_KEY = "feriados";
export const FERIADOS_TTL_MS = 24 * 60 * 60_000; // 1 día (cambian muy poco)

/** Año actual y el siguiente, así siempre hay "próximo feriado" en diciembre. */
export const feriadosYears = (today = new Date()) => [today.getFullYear(), today.getFullYear() + 1];

const nextDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  return dt.toISOString().slice(0, 10);
};

/**
 * Une días consecutivos en un solo feriado con rango, que es lo que espera el widget:
 * - mismo nombre (ej. Carnaval lunes y martes)
 * - un "puente turístico" pegado a un feriado (ej. 7 y 8 de diciembre).
 *   En ese caso se usa el nombre del feriado, no el del puente.
 */
export function toRawFeriados(items: ArgentinaDatosFeriado[]): RawFeriado[] {
  const sorted = [...items].sort((a, b) => a.fecha.localeCompare(b.fecha));
  const out: Array<RawFeriado & { soloPuente: boolean }> = [];
  for (const f of sorted) {
    const esPuente = f.tipo === "puente";
    const last = out[out.length - 1];
    const lastEnd = last ? last.endDate ?? last.startDate : null;
    const contiguo = !!last && !!lastEnd && nextDay(lastEnd) === f.fecha;

    if (last && contiguo && (last.name === f.nombre || esPuente || last.soloPuente)) {
      last.endDate = f.fecha;
      if (last.soloPuente && !esPuente) {
        last.name = f.nombre;
        last.soloPuente = false;
      }
    } else {
      out.push({ name: f.nombre, startDate: f.fecha, soloPuente: esPuente });
    }
  }
  return out.map(({ name, startDate, endDate }) => (endDate ? { name, startDate, endDate } : { name, startDate }));
}

export async function fetchFeriados(signal: AbortSignal): Promise<RawFeriado[]> {
  const years = feriadosYears();
  const results = await Promise.allSettled(
    years.map((y) => getJson<ArgentinaDatosFeriado[]>(`${BASE}/${y}`, signal))
  );

  // El año actual es imprescindible; el siguiente puede no estar publicado todavía.
  const [current, next] = results;
  if (current.status === "rejected") throw current.reason;
  const all = [...current.value, ...(next?.status === "fulfilled" ? next.value : [])];
  return toRawFeriados(all.filter((f) => f && typeof f.fecha === "string"));
}
