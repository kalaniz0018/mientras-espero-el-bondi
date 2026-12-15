// src/hooks/useFuentes.ts
// Qué medios y canales de streaming querés ver. Se guarda en este navegador.
// Guardamos los que OCULTASTE: así, si se suma un medio nuevo, aparece activado.
import { useCallback, useEffect, useState } from "react";

const KEY = "meeb:noticias:fuentes";
const EVENT = "meeb:fuentes"; // avisa a los otros componentes abiertos

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (v && Array.isArray(v.hidden)) return v.hidden.filter((x: unknown) => typeof x === "string");
  } catch {
    // dato roto: todo activado
  }
  return [];
}

export function useFuentes() {
  const [hidden, setHidden] = useState<string[]>(read);

  useEffect(() => {
    const sync = () => setHidden(read());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync); // otra pestaña
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const save = useCallback((next: string[]) => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ hidden: next }));
    } catch {
      // sin guardar, pero sigue funcionando en esta visita
    }
    setHidden(next);
    window.dispatchEvent(new Event(EVENT));
  }, []);

  /** Activa o desactiva una lista de medios de una vez */
  const setShown = useCallback(
    (ids: string[], shown: boolean) => {
      const cur = new Set(read());
      for (const id of ids) {
        if (shown) cur.delete(id);
        else cur.add(id);
      }
      save([...cur]);
    },
    [save]
  );

  return { hidden, isShown: (id: string) => !hidden.includes(id), setShown };
}
