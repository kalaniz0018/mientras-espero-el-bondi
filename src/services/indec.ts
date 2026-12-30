import { getJson } from "../hooks/useCachedFetch";

export type Valor = { nombre: string; valor: number };

/** Lo arma scripts/inflacion.mjs con los archivos del INDEC. */
export type Precios = {
  version: 1;
  periodo: string; // "2026-11"
  meses: { fecha: string; valor: number }[]; // los últimos 6, del más viejo al más nuevo
  interanual: number;
  acumulado: number;
  rubros: (Valor & { codigo: string })[]; // de mayor a menor
  regiones: Valor[]; // de mayor a menor
  productos?: { suben: Valor[]; bajan: Valor[] };
  indices: [mes: string, indice: number][];
};

/** Del período más viejo al más nuevo. Período: "2026-11", "2026-T3" (trimestre) o "2026-S1" (semestre). */
export type Serie = [periodo: string, valor: number][];

/** Lo arma scripts/informes.mjs con los archivos del INDEC y del IDECBA. */
export type Informes = {
  version: 1;
  canasta: { periodo: string; total: Serie; comida: Serie; de3: Serie; de5: number };
  /** Desde cuánto gana una familia de 4 con casa propia, en la Ciudad de Buenos Aires (IDECBA). */
  clases: { periodo: string; media: Serie; alta: Serie };
  sueldos: { periodo: string; mensual: Serie; total: Serie; privados: Serie; publicos: Serie; negro: Serie };
  trabajo: { periodo: string; desocupacion: Serie; empleo: Serie; informalidad: Serie; porEdad: Valor[]; porRegion: Valor[] };
  pobreza: { periodo: string; pobreza: Serie; indigencia: Serie; porEdad: Valor[]; porRegion: Valor[] };
  actividad: { periodo: string; actividad: Serie; suben: Valor[]; bajan: Valor[] };
  supermercados: { periodo: string; ventas: Serie };
};

export type DatosIndec = { precios: Precios; informes: Informes };

export const INDEC_CACHE_KEY = "indec@v3";
export const INDEC_TTL_MS = 60 * 60_000;

export async function fetchIndec(signal: AbortSignal): Promise<DatosIndec> {
  const base = import.meta.env.BASE_URL;
  const [precios, informes] = await Promise.all([
    getJson<Precios>(`${base}inflacion.json`, signal),
    getJson<Informes>(`${base}informes.json`, signal),
  ]);
  if (precios?.version !== 1 || !precios.meses?.length || !precios.rubros?.length)
    throw new Error("inflacion.json con formato inesperado");
  if (informes?.version !== 1 || !informes.supermercados?.ventas?.length || !informes.clases?.media?.length)
    throw new Error("informes.json con formato inesperado");
  return { precios, informes };
}

const MESES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

export const nombreMes = (fecha: string) => MESES[Number(fecha.slice(5, 7)) - 1] ?? "";
export const mesYAnio = (fecha: string) => `${nombreMes(fecha)} de ${fecha.slice(0, 4)}`;

const conSigno = (n: number) => (n < 0 ? "−" : "") + Math.abs(n).toLocaleString("es-AR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
export const porciento = (n: number) => `${conSigno(n)}%`;
export const pesos = (n: number) => `$ ${Math.round(n).toLocaleString("es-AR")}`;

// Los nombres oficiales no entran en un celular.
const RUBRO_CORTO: Record<string, string> = {
  "01": "Alimentos y bebidas",
  "02": "Alcohol y tabaco",
  "03": "Ropa y calzado",
  "04": "Vivienda, luz y gas",
  "05": "Hogar",
  "06": "Salud",
  "07": "Transporte",
  "08": "Comunicación",
  "09": "Recreación y cultura",
  "10": "Educación",
  "11": "Restaurantes y hoteles",
  "12": "Bienes y servicios",
};
export const nombreRubro = (r: { codigo: string; nombre: string }) => RUBRO_CORTO[r.codigo] ?? r.nombre;
