import { useEffect, useRef, useState } from "react";

const EVENTO = "meeb:config-guardada";
const DURACION_MS = 2000;

export const avisarGuardado = () => window.dispatchEvent(new Event(EVENTO));

export function useAvisoGuardado() {
  const [visible, setVisible] = useState(false);
  const [vuelta, setVuelta] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const mostrar = () => {
      setVisible(true);
      setVuelta((n) => n + 1);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setVisible(false), DURACION_MS);
    };
    window.addEventListener(EVENTO, mostrar);
    return () => {
      window.removeEventListener(EVENTO, mostrar);
      window.clearTimeout(timer.current);
    };
  }, []);

  return { visible, vuelta };
}

type Fase = "normal" | "corriendo" | "listo";

export function useRestaurar() {
  const [fase, setFase] = useState<Fase>("normal");
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const correr = (accion: () => void) => {
    if (fase !== "normal") return;
    setFase("corriendo");
    timers.current.push(
      window.setTimeout(() => {
        accion();
        setFase("listo");
        timers.current.push(window.setTimeout(() => setFase("normal"), DURACION_MS));
      }, 600),
    );
  };

  return { fase, correr };
}
