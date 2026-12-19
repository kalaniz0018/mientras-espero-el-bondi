import { useState, type ReactNode } from "react";
import { Panel } from "../UI/Panel";
import { MAX_FILAS, avisoSinEventos, type Competencia, type Evento, type Participante } from "./datosDeportes";

export function Escudo({ equipo, chico = false }: { equipo: Participante; chico?: boolean }) {
  const [fallo, setFallo] = useState(false);
  const medida = chico ? "h-5 w-5 text-[10px]" : "h-9 w-9";
  if (equipo.logo && !fallo) {
    return (
      <img
        src={equipo.logo}
        alt=""
        width={chico ? 20 : 36}
        height={chico ? 20 : 36}
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setFallo(true)}
        className={`${medida} shrink-0 object-contain`}
      />
    );
  }
  return (
    <span aria-hidden="true" className={`${medida} grid shrink-0 place-items-center rounded-full bg-gray-700 font-bold text-white`}>
      {equipo.corto.charAt(0)}
    </span>
  );
}

export function SinEventos({ competencias, que, plegado = false }: { competencias: Competencia[]; que: "partidos" | "torneos"; plegado?: boolean }) {
  const [abierto, abrir] = useState(false);
  if (!competencias.length) return null;
  if (plegado && !abierto) {
    const nombres = competencias.map((c) => c.nombre).join(", ");
    return (
      <button
        type="button"
        aria-expanded={false}
        onClick={() => abrir(true)}
        className="mt-3 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg bg-gray-900/40 px-3 py-2 text-left text-sm text-gray-300"
      >
        <span className="min-w-0">
          <span className="font-semibold text-white">Sin {que} estos días:</span> {nombres}
        </span>
        <span aria-hidden="true" className="shrink-0 text-emerald-300">▾</span>
      </button>
    );
  }
  return (
    <ul className="mt-3 space-y-2">
      {competencias.map((c) => (
        <li key={c.id} className="rounded-lg bg-gray-900/40 px-3 py-2.5 text-sm leading-snug">
          <p className="text-gray-300">
            <span className="font-semibold text-white">{c.nombre}.</span> {avisoSinEventos(c, que)}
          </p>
          {c.calendario && (
            <a
              href={c.calendario}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-flex min-h-[44px] items-center text-sm font-semibold text-emerald-300 underline underline-offset-2"
            >
              Ver calendario en el sitio oficial&nbsp;<span aria-hidden="true">&#8599;&#xFE0E;</span>
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

type ListaProps = {
  eventos: Evento[];
  fila: (e: Evento) => ReactNode;
  filaPanel: (e: Evento) => ReactNode;
  titulo: string;
  subtitulo: string;
  fuente: string;
};

export function ListaEventos({ eventos, fila, filaPanel, titulo, subtitulo, fuente }: ListaProps) {
  const [todos, verTodos] = useState(false);
  if (!eventos.length) return null;
  return (
    <>
      <ul className="mt-1 divide-y divide-gray-700">
        {eventos.slice(0, MAX_FILAS).map((e) => (
          <li key={e.id} className="py-3">
            {fila(e)}
          </li>
        ))}
      </ul>
      {eventos.length > MAX_FILAS && (
        <button
          type="button"
          aria-haspopup="dialog"
          onClick={() => verTodos(true)}
          className="mt-1 min-h-[44px] w-full rounded-lg bg-gray-700/60 text-sm font-semibold text-gray-100 transition hover:bg-gray-700"
        >
          Ver todos ({eventos.length})
        </button>
      )}
      {eventos.some((e) => e.estado === "en_juego") && (
        <p className="mt-3 text-xs leading-snug text-gray-400">
          Los partidos en juego se actualizan cada 15 minutos, no minuto a minuto.
        </p>
      )}
      {todos && (
        <Panel titulo={titulo} subtitulo={subtitulo} onCerrar={() => verTodos(false)}>
          <ul className="divide-y divide-gray-700/70">
            {eventos.map((e) => (
              <li key={e.id} className="py-1">
                {filaPanel(e)}
              </li>
            ))}
          </ul>
          <p className="mt-3 px-2 text-xs text-gray-400">Fuente: {fuente}</p>
        </Panel>
      )}
    </>
  );
}

export function Desplegable({ etiqueta, resumen, children, detalle }: { etiqueta: string; resumen: string; children: ReactNode; detalle: ReactNode }) {
  const [abierto, abrir] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-expanded={abierto}
        aria-label={resumen + (abierto ? ` Ocultar ${etiqueta}.` : ` Ver ${etiqueta}.`)}
        onClick={() => abrir(!abierto)}
        className="block w-full rounded-xl px-2 py-2 text-left transition hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
      >
        {children}
        <span aria-hidden="true" className="mt-2 block text-center text-xs font-semibold text-emerald-300">
          {abierto ? `Ocultar ${etiqueta} ▴` : `Ver ${etiqueta} ▾`}
        </span>
      </button>
      {abierto && <div className="px-2 pb-2">{detalle}</div>}
    </>
  );
}
