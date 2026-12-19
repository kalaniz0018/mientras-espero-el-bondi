import { useState } from "react";
import { Panel } from "../UI/Panel";
import { Encuentro, Goles } from "./Partido";
import { LIGAS_FUTBOL, MAX_FILAS, fechaCorta, ordenar, textoAccesible, type DatosDeporte, type Evento } from "./datosDeportes";
import { useLigas } from "../../hooks/useLigas";

const nombreLiga = (datos: DatosDeporte, id: string) =>
  LIGAS_FUTBOL.find((l) => l.id === id)?.nombre ?? datos.competencias.find((c) => c.id === id)?.nombre ?? id;

function FilaPanel({ evento, datos, ahora }: { evento: Evento; datos: DatosDeporte; ahora: number }) {
  const [abierto, abrir] = useState(false);
  const liga = nombreLiga(datos, evento.competencia);
  const conGoles = evento.estado === "en_juego" || evento.estado === "terminado";
  const contenido = <Encuentro evento={evento} liga={liga} generado={datos.generado} ahora={ahora} />;
  return (
    <li className="py-1">
      {conGoles ? (
        <button
          type="button"
          aria-expanded={abierto}
          aria-label={textoAccesible(evento, liga, ahora) + (abierto ? " Ocultar goles." : " Ver goles.")}
          onClick={() => abrir(!abierto)}
          className="block w-full rounded-xl px-2 py-2 text-left transition hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
          {contenido}
          <span aria-hidden="true" className="mt-2 block text-center text-xs font-semibold text-emerald-300">
            {abierto ? "Ocultar goles ▴" : "Ver goles ▾"}
          </span>
        </button>
      ) : (
        <div className="px-2 py-2">{contenido}</div>
      )}
      {abierto && (
        <div className="px-2 pb-2">
          <Goles evento={evento} />
        </div>
      )}
    </li>
  );
}

export function Futbol({ datos, ahora }: { datos: DatosDeporte; ahora: number }) {
  const { elegidas } = useLigas();
  const [todos, verTodos] = useState(false);
  const caidas = datos.competencias.filter((c) => !c.ok && elegidas.includes(c.id));
  const eventos = ordenar(
    datos.eventos.filter((e) => elegidas.includes(e.competencia) && e.participantes.length === 2),
    ahora,
  );
  const hayEnJuego = eventos.some((e) => e.estado === "en_juego");

  if (elegidas.length === 0) {
    return <p className="py-6 text-center text-sm text-gray-300" role="status">Elegí tus ligas en Configuración.</p>;
  }

  return (
    <>
      {eventos.length ? (
        <ul className="mt-1 divide-y divide-gray-700">
          {eventos.slice(0, MAX_FILAS).map((e) => (
            <li key={e.id} className="py-3">
              <Encuentro evento={e} liga={nombreLiga(datos, e.competencia)} generado={datos.generado} ahora={ahora} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-6 text-center text-sm text-gray-300" role="status">
          No hay partidos de tus ligas entre el {fechaCorta(datos.desde)} y el {fechaCorta(datos.hasta)}.
        </p>
      )}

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

      {hayEnJuego && (
        <p className="mt-3 text-xs leading-snug text-gray-400">
          Los partidos en juego se actualizan cada 15 minutos, no minuto a minuto.
        </p>
      )}

      {caidas.length > 0 && (
        <p className="mt-3 text-xs leading-snug text-amber-200/80" role="status">
          Ahora no pudimos traer: {caidas.map((c) => nombreLiga(datos, c.id)).join(", ")}.
        </p>
      )}

      {todos && (
        <Panel titulo="Fútbol" subtitulo={`${eventos.length} partidos · tocá uno para ver los goles`} onCerrar={() => verTodos(false)}>
          <ul className="divide-y divide-gray-700/70">
            {eventos.map((e) => (
              <FilaPanel key={e.id} evento={e} datos={datos} ahora={ahora} />
            ))}
          </ul>
          <p className="mt-3 px-2 text-xs text-gray-400">Fuente: {datos.fuente.nombre}</p>
        </Panel>
      )}
    </>
  );
}
