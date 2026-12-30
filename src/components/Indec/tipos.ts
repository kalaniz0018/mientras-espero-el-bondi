import type { Valor } from "../../services/indec";

/** Para el bolsillo de la gente: verde es mejor, rojo es peor. */
export type Tono = "mejor" | "peor" | "neutro";

export const TONO: Record<Tono, string> = {
  mejor: "bg-emerald-400/20 text-emerald-300 claro:bg-[#4ade80] claro:text-black",
  peor: "bg-red-400/20 text-red-300 claro:bg-[#ff7b7b] claro:text-black",
  neutro: "bg-gray-700 text-gray-100",
};

export type Punto = { fecha: string; anio?: string; valor: number };

/** Cómo venía. `enteros`: el informe solo publica el número redondeado. */
export type Curva = { tipo: "curva"; titulo: string; puntos: Punto[]; enPesos?: boolean; enteros?: boolean };
export type Contra = { tipo: "contra"; titulo: string; puntos: (Punto & { precios: number })[] };
export type Signo = { tipo: "signo"; titulo: string; puntos: Punto[] };
export type Barras = {
  tipo: "barras";
  titulo: string;
  filas: Valor[];
  enPesos?: boolean;
  enteros?: boolean;
  promedio?: { valor: number; texto: string };
};
export type Grafico = Curva | Contra | Signo | Barras;

export type Dato = {
  nombre: string;
  valor: string;
  tono: Tono;
  nota: string;
  /** Personitas: "Unas N de cada 100 …" */
  cien?: { cuantos: number; texto: string };
  grafico?: Grafico;
  /** Para entender bien el dato; va abajo del gráfico */
  aclaracion?: string;
  /** Si no son los del tema */
  fuente?: string;
  periodo?: string;
  cobertura?: string;
};

export type Tema = {
  id: string;
  nombre: string;
  periodo: string;
  cobertura: string;
  fuente: string;
  datos: Dato[];
};
