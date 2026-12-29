import { useState } from "react";

export type Tema = "claro" | "oscuro";

const CLAVE = "tema@v1";

// Si todavía no eligió, se usa el tema del teléfono.
const leer = (): Tema => {
  try {
    const guardado = localStorage.getItem(CLAVE);
    if (guardado === "claro" || guardado === "oscuro") return guardado;
  } catch {
    // sin almacenamiento: queda el del teléfono
  }
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "claro" : "oscuro";
};

export const aplicarTema = (tema: Tema = leer()) => {
  document.documentElement.dataset.tema = tema;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", tema === "claro" ? "#f3f4f6" : "#111827");
};

export function useTema() {
  const [tema, setTemaState] = useState<Tema>(leer);
  const setTema = (nuevo: Tema) => {
    setTemaState(nuevo);
    aplicarTema(nuevo);
    try {
      localStorage.setItem(CLAVE, nuevo);
    } catch {
      return;
    }
  };
  return { tema, setTema };
}
