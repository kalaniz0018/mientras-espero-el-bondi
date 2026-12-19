import { useCallback, useEffect, useState } from "react";
import {
  MAX_FAVORITOS,
  fetchEstadoViaje,
  type EstadoViaje,
  type Favorito,
} from "../services/transporte";

const KEY = "meeb:miviaje";
const CADA_MS = 60_000;

const esFavorito = (x: unknown): x is Favorito => {
  const f = x as Favorito;
  if (!f || typeof f.id !== "string" || typeof f.linea !== "string") return false;
  if (f.tipo === "subte" || f.tipo === "tren") return true;
  return (
    f.tipo === "colectivo" &&
    typeof f.ramal === "string" &&
    typeof f.parada === "string"
  );
};

const leer = (): Favorito[] => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(s) ? s.filter(esFavorito).slice(0, MAX_FAVORITOS) : [];
  } catch {
    return [];
  }
};

export function useFavoritosViaje() {
  const [favoritos, setFavoritos] = useState<Favorito[]>(leer);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(favoritos));
    } catch {
      return;
    }
  }, [favoritos]);

  const guardar = (lista: Favorito[]) =>
    setFavoritos(lista.slice(0, MAX_FAVORITOS));

  return { favoritos, guardar };
}

export function useEstadoViaje(favoritos: Favorito[]) {
  const [estado, setEstado] = useState<EstadoViaje | null>(null);
  const [fallo, setFallo] = useState(false);
  const [vuelta, setVuelta] = useState(0);
  const clave = JSON.stringify(favoritos);

  useEffect(() => {
    let vivo = true;
    const lista = JSON.parse(clave) as Favorito[];
    if (lista.length === 0) {
      setEstado(null);
      return;
    }
    const traer = () =>
      fetchEstadoViaje(lista)
        .then((e) => {
          if (!vivo) return;
          setEstado(e);
          setFallo(false);
        })
        .catch(() => {
          if (vivo) setFallo(true);
        });
    traer();
    const t = window.setInterval(traer, CADA_MS);
    return () => {
      vivo = false;
      window.clearInterval(t);
    };
  }, [clave, vuelta]);

  const reintentar = useCallback(() => setVuelta((v) => v + 1), []);

  return { estado, fallo, reintentar };
}
