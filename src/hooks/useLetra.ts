import { useState } from "react";

export type Letra = "normal" | "grande";

const CLAVE = "letra@v1";

const leer = (): Letra => {
  try {
    return localStorage.getItem(CLAVE) === "grande" ? "grande" : "normal";
  } catch {
    return "normal";
  }
};

export const aplicarLetra = (letra: Letra = leer()) => {
  document.documentElement.style.fontSize = letra === "grande" ? "112.5%" : "";
};

export function useLetra() {
  const [letra, setLetraState] = useState<Letra>(leer);
  const setLetra = (nueva: Letra) => {
    setLetraState(nueva);
    aplicarLetra(nueva);
    try {
      localStorage.setItem(CLAVE, nueva);
    } catch {
      return;
    }
  };
  return { letra, setLetra };
}
