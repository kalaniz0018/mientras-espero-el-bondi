import type { Serie } from "../../services/indec";

export const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const redondear = (n: number) => Math.round(n * 10) / 10;

/** Cuánto cambió cada mes contra `mesesAtras` antes, con los índices del INDEC. */
export const variaciones = (indices: Serie, mesesAtras: number): Serie =>
  indices.slice(mesesAtras).map(([mes, indice], i) => [mes, redondear((indice / indices[i][1] - 1) * 100)]);
