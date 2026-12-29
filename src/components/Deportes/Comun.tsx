import { useState, type ReactNode } from "react";
import { Panel } from "../UI/Panel";
import { MAX_FILAS, avisoSinEventos, type Competencia, type Evento, type Participante } from "./datosDeportes";

export function Escudo({ equipo, chico = false }: { equipo: Participante; chico?: boolean }) {
  const [fallo, setFallo] = useState(false);
  const medida = chico ? "h-5 w-5 text-[0.75rem]" : "h-9 w-9";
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
    <span aria-hidden="true" className={`${medida} grid shrink-0 place-items-center rounded-full bg-gray-700 font-bold text-tinta`}>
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
          <span className="font-semibold text-tinta">Sin {que} estos días:</span> {nombres}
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
            <span className="font-semibold text-tinta">{c.nombre}.</span> {avisoSinEventos(c, que)}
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
  grupo: (e: Evento) => string;
  fila: (e: Evento) => ReactNode;
  filaPanel: (e: Evento) => ReactNode;
  titulo: string;
  subtitulo: string;
  fuente: string;
};

function agrupar(eventos: Evento[], grupo: (e: Evento) => string) {
  const grupos = new Map<string, Evento[]>();
  for (const e of eventos) {
    const clave = grupo(e);
    grupos.set(clave, [...(grupos.get(clave) ?? []), e]);
  }
  return [...grupos.entries()].map(([nombre, lista]) => ({ nombre, lista }));
}

function Grupos({ grupos, render, separador, espacio }: { grupos: { nombre: string; lista: Evento[] }[]; render: (e: Evento) => ReactNode; separador: string; espacio: string }) {
  return (
    <>
      {grupos.map((g) => (
        <section key={g.nombre} className="mt-3 first:mt-1">
          <h3 className="border-b border-gray-700 pb-1.5 text-xs font-bold uppercase tracking-wide text-emerald-300">{g.nombre}</h3>
          <ul className={`divide-y ${separador}`}>
            {g.lista.map((e) => (
              <li key={e.id} className={espacio}>
                {render(e)}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

export function ListaEventos({ eventos, grupo, fila, filaPanel, titulo, subtitulo, fuente }: ListaProps) {
  const [todos, verTodos] = useState(false);
  if (!eventos.length) return null;
  const todosAgrupados = agrupar(eventos, grupo);
  const elegidos = new Set<Evento>();
  for (let vuelta = 0; elegidos.size < Math.min(MAX_FILAS, eventos.length); vuelta++)
    for (const g of todosAgrupados) if (g.lista[vuelta] && elegidos.size < MAX_FILAS) elegidos.add(g.lista[vuelta]);
  const primeros = todosAgrupados
    .map((g) => ({ nombre: g.nombre, lista: g.lista.filter((e) => elegidos.has(e)) }))
    .filter((g) => g.lista.length);
  return (
    <>
      <Grupos grupos={primeros} render={fila} separador="divide-gray-700" espacio="py-3" />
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
          <Grupos grupos={todosAgrupados} render={filaPanel} separador="divide-gray-700/70" espacio="py-1" />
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
        className="block w-full rounded-xl px-2 py-2 text-left transition hover:bg-tinta/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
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
