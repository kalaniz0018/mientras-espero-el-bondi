import { useEffect, useRef } from "react";

// El botón "atrás" del celular cierra lo último que se abrió, en vez de salir de la app.
// Cada pantalla abierta suma un paso al historial del navegador; al cerrarla, se saca.
type Capa = { cerrar: () => void };

const capas: Capa[] = [];
let volviendo = false;
let pendiente = false;

const nivel = () => Number(history.state?.capas) || 0;

const sincronizar = () => {
  pendiente = false;
  if (volviendo) return;
  const falta = capas.length - nivel();
  if (falta < 0) {
    volviendo = true;
    history.go(falta);
  }
  for (let i = 0; i < falta; i++) history.pushState({ capas: nivel() + 1 }, "");
};

// Espera a que React termine: si se cierra una pantalla y se abre otra, queda un solo paso.
const programar = () => {
  if (pendiente) return;
  pendiente = true;
  setTimeout(sincronizar);
};

window.addEventListener("popstate", () => {
  if (volviendo) volviendo = false;
  else while (capas.length > nivel()) capas.pop()?.cerrar();
  programar();
});

export function useAtras(cerrar: () => void, abierto = true) {
  const cerrarRef = useRef(cerrar);
  useEffect(() => {
    cerrarRef.current = cerrar;
  });

  useEffect(() => {
    if (!abierto) return;
    const capa: Capa = { cerrar: () => cerrarRef.current() };
    capas.push(capa);
    programar();
    return () => {
      const i = capas.indexOf(capa);
      if (i !== -1) capas.splice(i, 1);
      programar();
    };
  }, [abierto]);
}
