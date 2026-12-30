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

export const PRECIOS_CACHE_KEY = "indec-precios@v1";
export const PRECIOS_TTL_MS = 60 * 60_000;

export async function fetchPrecios(signal: AbortSignal): Promise<Precios> {
  const datos = await getJson<Precios>(`${import.meta.env.BASE_URL}inflacion.json`, signal);
  if (datos?.version !== 1 || !datos.meses?.length || !datos.rubros?.length)
    throw new Error("inflacion.json con formato inesperado");
  return datos;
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
