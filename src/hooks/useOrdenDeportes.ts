import { useCallback, useEffect, useState } from "react";
import { LISTA_DEPORTES } from "../components/Deportes/datosDeportes";

const KEY = "meeb:deportes:orden";
const EVENT = "meeb:orden-deportes";
const FABRICA = LISTA_DEPORTES.map((d) => d.id);

function read(): string[] {
  let guardado: unknown = null;
  try {
    guardado = JSON.parse(localStorage.getItem(KEY) ?? "null");
  } catch {
    guardado = null;
  }
  const lista = Array.isArray(guardado) ? guardado.filter((x): x is string => typeof x === "string" && FABRICA.includes(x)) : [];
  const unicos = lista.filter((x, i) => lista.indexOf(x) === i);
  return [...unicos, ...FABRICA.filter((x) => !unicos.includes(x))];
}

export function useOrdenDeportes() {
  const [orden, setOrden] = useState<string[]>(read);

  useEffect(() => {
    const sync = () => setOrden(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const guardar = useCallback((next: string[]) => {
    setOrden(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      return;
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  const mover = useCallback(
    (id: string, dir: -1 | 1) => {
      const next = [...read()];
      const i = next.indexOf(id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= next.length) return;
      [next[i], next[j]] = [next[j], next[i]];
      guardar(next);
    },
    [guardar],
  );

  return { orden, mover, restaurar: () => guardar(FABRICA) };
}
