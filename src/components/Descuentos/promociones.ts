export const categorias = ["Todos", "Súper", "Farmacia", "Café y helado"];
export const MAX_FILAS = 4;

export const logos: Record<string, string> = {
  Carrefour: "carrefour.svg",
  ChangoMás: "changomas.ico",
  Coto: "coto.ico",
  Día: "dia.ico",
  Disco: "disco.png",
  Jumbo: "jumbo.png",
  Farmacity: "farmacity.png",
  "Café Martínez": "cafemartinez.png",
  "Lucciano's": "luccianos.png",
};

export type Descuento = {
  id: string;
  comercio: string;
  categoria: string;
  porcentaje: number;
  tipo: string;
  detalle: string;
  parcial: boolean;
  fuente: string;
  url: string;
  desde: string | null;
  hasta: string | null;
};

export type ItemOferta = {
  oferta: string;
  producto: string;
  extras: string[];
  hasta: string | null;
};

export type GrupoOfertas = {
  id: string;
  comercio: string;
  categoria: string;
  fuente: string;
  url: string;
  items: ItemOferta[];
};

export type Promos = {
  version: 1;
  generado: string;
  fuentes: { id: string; nombre: string; ok: boolean }[];
  descuentos: Descuento[];
  ofertas: GrupoOfertas[];
};

const formatoFecha = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Argentina/Buenos_Aires",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export const hoyEnArgentina = (fecha = new Date()) => formatoFecha.format(fecha);

export const fechaCorta = (fecha: string) => {
  const [, mes, dia] = fecha.split("-");
  return Number(dia) + "/" + Number(mes);
};

export const vigenteHoy = (desde: string | null, hasta: string | null, hoy: string) =>
  (!desde || desde <= hoy) && (!hasta || hoy <= hasta);

export function actualizado(generado: string, hoy: string) {
  const fecha = hoyEnArgentina(new Date(generado));
  if (fecha === hoy) return "Actualizado hoy";
  return "Actualizado el " + fechaCorta(fecha);
}

const URL_LOCAL = import.meta.env.BASE_URL + "promos.json";
const URL_PUBLICADA = "https://kalaniz0018.github.io/mientras-espero-el-bondi/promos.json";

const esPromos = (x: unknown): x is Promos =>
  !!x && (x as Promos).version === 1 && Array.isArray((x as Promos).descuentos) && Array.isArray((x as Promos).ofertas);

async function pedir(url: string, signal: AbortSignal) {
  const res = await fetch(url, { signal, cache: "no-cache" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const datos: unknown = await res.json();
  if (!esPromos(datos)) throw new Error("promos.json con formato inesperado");
  return datos;
}

export async function traerPromos(signal: AbortSignal) {
  try {
    return await pedir(URL_LOCAL, signal);
  } catch (err) {
    if (!import.meta.env.DEV || signal.aborted) throw err;
    return pedir(URL_PUBLICADA, signal);
  }
}

export function filtrarHoy(promos: Promos, hoy: string) {
  const caidas = new Set(promos.fuentes.filter(f => !f.ok).map(f => f.nombre));
  const descuentos = promos.descuentos
    .filter(d => !caidas.has(d.fuente) && vigenteHoy(d.desde, d.hasta, hoy) && d.porcentaje > 0 && d.porcentaje <= 100)
    .sort((a, b) => Number(a.parcial) - Number(b.parcial) || b.porcentaje - a.porcentaje || a.comercio.localeCompare(b.comercio, "es"));
  const ofertas = promos.ofertas
    .filter(g => !caidas.has(g.fuente))
    .map(g => ({ ...g, items: g.items.filter(i => vigenteHoy(null, i.hasta, hoy)) }))
    .filter(g => g.items.length > 0);
  return { descuentos, ofertas };
}

export function porComercio(descuentos: Descuento[]) {
  const grupos = new Map<string, Descuento[]>();
  for (const d of descuentos) grupos.set(d.comercio, [...(grupos.get(d.comercio) ?? []), d]);
  return [...grupos.values()];
}

export function primeraFecha(items: ItemOferta[]) {
  const fechas = items.map(i => i.hasta).filter((f): f is string => !!f).sort();
  return fechas[0] ?? null;
}
