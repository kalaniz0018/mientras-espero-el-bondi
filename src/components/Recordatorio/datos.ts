import { sumarDias } from "./fechas";

export type Item = {
  id: string;
  texto: string;
  hora: string;
  fecha: string;
  hecho: boolean;
  hechoEn?: string;
  migrado?: string;
};

const KEY = "meeb:recordatorios";
const KEY_ANTERIOR = "meeb:parahoy";
const DIAS_GUARDADOS = 7;

export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const esItem = (x: unknown): x is Item => {
  const i = x as Item;
  return (
    !!i &&
    typeof i.id === "string" &&
    typeof i.texto === "string" &&
    typeof i.hora === "string" &&
    typeof i.fecha === "string" &&
    typeof i.hecho === "boolean"
  );
};

const leerJSON = (clave: string) => {
  try {
    return JSON.parse(localStorage.getItem(clave) ?? "null");
  } catch {
    return null;
  }
};

type ItemAnterior = { id: string; texto: string; hora: string; hecho: boolean; origen?: string };

const migrar = (hoy: string): Item[] => {
  const anterior = leerJSON(KEY_ANTERIOR);
  if (!anterior || typeof anterior.fecha !== "string") return [];
  const lista: ItemAnterior[] = [
    ...(Array.isArray(anterior.pendientes) ? anterior.pendientes : []),
    ...(Array.isArray(anterior.items) ? anterior.items : []),
  ];
  return lista
    .map((i) => ({
      id: i?.id,
      texto: i?.texto,
      hora: i?.hora,
      fecha: i?.origen ?? anterior.fecha,
      hecho: i?.hecho,
      hechoEn: i?.hecho ? anterior.fecha : undefined,
      migrado: hoy,
    }))
    .filter(esItem);
};

export const limpiar = (items: Item[], hoy: string) => {
  const limite = sumarDias(hoy, -DIAS_GUARDADOS);
  return items.filter((i) => [i.fecha, i.hechoEn, i.migrado].some((f) => !!f && f >= limite));
};

export const leer = (hoy: string): Item[] => {
  const guardado = leerJSON(KEY);
  const items = Array.isArray(guardado?.sueltos) ? guardado.sueltos.filter(esItem) : migrar(hoy);
  return limpiar(items, hoy);
};

export const escribir = (items: Item[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ sueltos: items }));
  } catch {
    return;
  }
};

export const porHora = (a: Item, b: Item) => (a.hora || "99:99").localeCompare(b.hora || "99:99");

export const armarVista = (items: Item[], hoy: string) => {
  const abiertos = items.filter((i) => !i.hecho);
  return {
    hoy: abiertos.filter((i) => i.fecha === hoy).sort(porHora),
    hechos: items.filter((i) => i.hecho && i.hechoEn === hoy).sort(porHora),
    proximos: abiertos.filter((i) => i.fecha > hoy),
    atrasados: abiertos.filter((i) => i.fecha < hoy),
  };
};

export const cambiar = (items: Item[], id: string, cambios: Partial<Item>) =>
  items.map((i) => (i.id === id ? { ...i, ...cambios } : i));
