import { useCallback, useEffect, useState } from "react";
import { LIGAS_FUTBOL } from "../components/Deportes/datosDeportes";

const KEY = "meeb:deportes:ligas";
const EVENT = "meeb:ligas";
const TODAS = LIGAS_FUTBOL.map((l) => l.id);

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (v && Array.isArray(v.elegidas)) return v.elegidas.filter((x: unknown) => typeof x === "string" && TODAS.includes(x));
  } catch {
    return TODAS;
  }
  return TODAS;
}

export function useLigas() {
  const [elegidas, setElegidas] = useState<string[]>(read);

  useEffect(() => {
    const sync = () => setElegidas(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const cambiar = useCallback((id: string, activa: boolean) => {
    const actual = new Set(read());
    if (activa) actual.add(id);
    else actual.delete(id);
    const next = TODAS.filter((l) => actual.has(l));
    try {
      localStorage.setItem(KEY, JSON.stringify({ elegidas: next }));
    } catch {
      setElegidas(next);
      return;
    }
    setElegidas(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return { elegidas, activa: (id: string) => elegidas.includes(id), cambiar };
}
