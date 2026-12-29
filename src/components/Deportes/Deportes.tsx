import { useEffect, useState, type ReactNode } from "react";
import { Card } from "../UI/Card";
import { ChipScroller } from "../UI/ChipScroller";
import { Futbol } from "./Futbol";
import { Basquet } from "./Basquet";
import { Tenis } from "./Tenis";
import { F1 } from "./F1";
import { Ajedrez } from "./Ajedrez";
import { eventosFutbol, haceTexto, traerDeporte, type DatosDeporte, type Evento } from "./datosDeportes";
import { useLigas } from "../../hooks/useLigas";
import { useOrdenDeportes } from "../../hooks/useOrdenDeportes";

type Deporte = {
  id: string;
  nombre: string;
  archivo: string;
  Vista: (p: { datos: DatosDeporte; ahora: number }) => ReactNode;
  eventos: (d: DatosDeporte, ligas: string[]) => Evento[];
  siempre?: boolean;
};

const todos = (d: DatosDeporte) => d.eventos;

const DEPORTES: Deporte[] = [
  { id: "futbol", nombre: "Fútbol", archivo: "futbol.json", Vista: Futbol, eventos: eventosFutbol },
  { id: "f1", nombre: "F1", archivo: "f1.json", Vista: F1, eventos: todos, siempre: true },
  { id: "tenis", nombre: "Tenis", archivo: "tenis.json", Vista: Tenis, eventos: todos, siempre: true },
  { id: "ajedrez", nombre: "Ajedrez", archivo: "ajedrez.json", Vista: Ajedrez, eventos: todos, siempre: true },
  { id: "basquet", nombre: "Básquet", archivo: "basquet.json", Vista: Basquet, eventos: todos },
];

const AVISO = "Resultados informativos. Pueden demorar unos minutos.";
const KEY_ULTIMO = "meeb:deportes:ultimo";
const REFRESCO_MS = 5 * 60_000;

const leerUltimo = () => {
  try {
    return localStorage.getItem(KEY_ULTIMO);
  } catch {
    return null;
  }
};

type Carga = Record<string, DatosDeporte | "error">;

export function Deportes({ className = "" }: { className?: string }) {
  const [carga, setCarga] = useState<Carga>({});
  const [ultimo, setUltimo] = useState(leerUltimo);
  const [ahora, setAhora] = useState(Date.now);

  useEffect(() => {
    let control = new AbortController();
    const traer = () => {
      control.abort();
      control = new AbortController();
      const { signal } = control;
      setAhora(Date.now());
      for (const d of DEPORTES) {
        traerDeporte(d.archivo, signal)
          .then((datos) => setCarga((c) => ({ ...c, [d.id]: datos })))
          .catch(() => {
            if (!signal.aborted) setCarga((c) => (c[d.id] && c[d.id] !== "error" ? c : { ...c, [d.id]: "error" }));
          });
      }
    };
    traer();
    const intervalo = window.setInterval(() => {
      if (document.visibilityState === "visible") traer();
    }, REFRESCO_MS);
    const reloj = window.setInterval(() => setAhora(Date.now()), 60_000);
    const alVolver = () => {
      if (document.visibilityState === "visible") traer();
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      control.abort();
      clearInterval(intervalo);
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, []);

  const { elegidas } = useLigas();
  const { orden } = useOrdenDeportes();
  const cargados = DEPORTES.flatMap((d) => {
    const datos = carga[d.id];
    if (!datos || datos === "error" || !datos.competencias.some((c) => c.ok)) return [];
    const eventos = d.eventos(datos, elegidas);
    return [{ ...d, cantidad: eventos.length, enJuego: eventos.some((e) => e.estado === "en_juego"), fijo: !!d.siempre }];
  }).sort((a, b) => orden.indexOf(a.id) - orden.indexOf(b.id));
  const visibles = cargados.filter((d) => d.cantidad > 0 || d.fijo);
  const conDatos = visibles.length ? visibles : cargados.slice(0, 1);
  const actual = conDatos.find((d) => d.id === ultimo) ?? conDatos.find((d) => d.enJuego) ?? conDatos[0];
  const datos = actual ? (carga[actual.id] as DatosDeporte) : null;
  const cargando = DEPORTES.some((d) => !carga[d.id]);

  const elegir = (id: string) => {
    setUltimo(id);
    try {
      localStorage.setItem(KEY_ULTIMO, id);
    } catch {
      return;
    }
  };

  return (
    <section className={"min-w-0 " + className} aria-label="Deportes">
      <Card
        title="Deportes"
        icon="🏟️"
        accion={datos ? <span className="text-xs text-gray-400">Actualizado {haceTexto(datos.generado, ahora)}</span> : undefined}
      >
        {actual && datos ? (
          <>
            <ChipScroller label="Deportes" className="mt-2">
              {conDatos.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={d.id === actual.id}
                  onClick={() => elegir(d.id)}
                  className="min-h-[44px] shrink-0 snap-start whitespace-nowrap rounded-full border border-gray-600 px-4 text-sm text-gray-300 transition aria-pressed:border-emerald-400 aria-pressed:bg-emerald-400/10 aria-pressed:text-emerald-200"
                >
                  {d.enJuego && (
                    <span aria-hidden="true" className="mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-400 align-middle" />
                  )}
                  {d.nombre}
                  {d.enJuego && <span className="sr-only"> (hay algo en juego)</span>}
                </button>
              ))}
            </ChipScroller>
            <actual.Vista datos={datos} ahora={ahora} />
            <p className="mt-3 text-xs text-gray-400">Fuente: {datos.fuente.nombre}</p>
          </>
        ) : (
          <p className="py-6 text-center text-sm text-gray-300" role="status">
            {cargando ? "Buscando resultados…" : "No pudimos traer los resultados. Probá más tarde."}
          </p>
        )}
        <p className="mt-1 text-xs leading-snug text-gray-400">{AVISO}</p>
      </Card>
    </section>
  );
}
