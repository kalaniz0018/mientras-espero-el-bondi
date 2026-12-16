export const categorias = ["Súper", "Comida", "Combustible", "Farmacia"];
export const dias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

export type Promocion = {
  id: string;
  categoria: string;
  comercio: string;
  logo?: string;
  tipo: string;
  porcentaje: number;
  entidad: string;
  medio: string;
  zonas: string[];
  dias: number[];
  desde: string;
  hasta: string;
  verificada: string;
  tope: number | null;
  periodo: string;
  minimo?: number;
  condiciones: string[];
  url: string;
};

export type Preferencias = { medios: string[]; zona: string };
export const sinFiltros: Preferencias = { medios: [], zona: "" };
export const clave = "meeb:descuentos:v1";

const formatoFecha = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Argentina/Buenos_Aires",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const moneda = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });

export const hoyEnArgentina = (fecha = new Date()) => formatoFecha.format(fecha);
export const fechaCorta = (fecha: string) => fecha.split("-").reverse().join("/");
export const pesos = (valor: number) => "$" + moneda.format(valor);
export const medioDePago = (promo: Promocion) => [promo.entidad, promo.medio].filter(Boolean).join(" · ");

export function guardarPreferencias(preferencias: Preferencias) {
  try {
    localStorage.setItem(clave, JSON.stringify(preferencias));
    return true;
  } catch {
    return false;
  }
}

export function leerPreferencias(): Preferencias {
  try {
    const valor = JSON.parse(localStorage.getItem(clave) ?? "null");
    if (typeof valor?.zona === "string" && Array.isArray(valor.medios) &&
        valor.medios.every((medio: unknown) => typeof medio === "string")) return valor;
  } catch {
    return sinFiltros;
  }
  return sinFiltros;
}

export function vigente(promo: Promocion, fecha: string) {
  return promo.desde <= fecha && fecha <= promo.hasta &&
    promo.verificada <= fecha && promo.dias.includes(new Date(fecha).getUTCDay()) &&
    promo.porcentaje > 0 && promo.porcentaje <= 100 && promo.url.startsWith("https://");
}

export function coincide(promo: Promocion, { medios, zona }: Preferencias) {
  return (!zona || !promo.zonas.length || promo.zonas.includes(zona)) &&
    (!medios.length || medios.includes(medioDePago(promo)));
}

export function compraParaTope({ tope, porcentaje, minimo }: Promocion) {
  if (!tope || porcentaje <= 0) return null;
  return Math.max(minimo ?? 0, Math.ceil(tope * 10000 / porcentaje) / 100);
}

export function textoDias(numeros: number[]) {
  if (numeros.length === 7) return "Todos los días";
  if (numeros.length > 3) return numeros.map(n => dias[n].slice(0, 3)).join(" · ");
  return numeros.map(n => dias[n]).join(" y ");
}
