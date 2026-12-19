import { ListaEventos } from "./Comun";
import { Estado } from "./Partido";
import { diaTexto, horaAR, type DatosDeporte, type Evento, type Participante } from "./datosDeportes";

function Jugador({ jugador, evento, blancas }: { jugador: Participante; evento: Evento; blancas: boolean }) {
  const terminado = evento.estado === "terminado";
  const apagado = terminado && jugador.marcador === "0";
  const argentino = jugador.pais === "ARG";
  return (
    <div className={`flex items-center gap-2 rounded-md px-1 ${argentino ? "bg-sky-400/10" : ""}`}>
      <span
        aria-label={blancas ? "Blancas" : "Negras"}
        className={`h-3 w-3 shrink-0 rounded-full border border-gray-400 ${blancas ? "bg-white" : "bg-gray-950"}`}
      />
      {jugador.pais && (
        <span className="w-8 shrink-0 text-center text-[10px] font-bold tracking-wide text-gray-400">{jugador.pais}</span>
      )}
      <span className={`min-w-0 flex-1 truncate text-sm ${apagado ? "text-gray-400" : "font-semibold text-white"}`} title={jugador.nombre}>
        {jugador.nombre}
        {jugador.nota && <span className="ml-1 text-xs font-normal text-gray-400">{jugador.nota}</span>}
      </span>
      <span className={`w-6 shrink-0 text-center text-base tabular-nums ${jugador.marcador === "1" ? "font-bold text-white" : "text-gray-400"}`}>
        {jugador.marcador ?? ""}
      </span>
    </div>
  );
}

function Partida({ evento, ahora }: { evento: Evento; ahora: number }) {
  const linea = [evento.torneo?.ronda, diaTexto(evento.fecha, ahora)].filter(Boolean).join(" · ");
  return (
    <>
      <p className="truncate text-xs font-semibold text-gray-300">{evento.torneo?.nombre}</p>
      <div className="flex items-center justify-between gap-2 text-xs text-gray-400">
        <span className="min-w-0 truncate">{linea}</span>
        <span className="shrink-0">
          {evento.estado === "sin_dato" ? "Sin resultado" : <Estado evento={evento} />}
        </span>
      </div>
      <div className="mt-2 space-y-1">
        {evento.participantes.map((j, i) => (
          <Jugador key={j.id + i} jugador={j} evento={evento} blancas={i === 0} />
        ))}
      </div>
    </>
  );
}

export function Ajedrez({ datos, ahora }: { datos: DatosDeporte; ahora: number }) {
  const orden = datos.competencias.map((c) => c.id);
  const eventos = datos.eventos
    .map((e, i) => ({ e, i }))
    .sort((a, b) => orden.indexOf(a.e.competencia) - orden.indexOf(b.e.competencia) || a.i - b.i)
    .map((x) => x.e);
  const general = datos.competencias.find((c) => c.id === "ajedrez");
  const fila = (e: Evento) => <Partida evento={e} ahora={ahora} />;
  return (
    <>
      <ListaEventos
        eventos={eventos}
        titulo="Ajedrez"
        subtitulo={`${eventos.length} partidas de torneos grandes`}
        fuente={datos.fuente.nombre}
        fila={fila}
        filaPanel={(e) => <div className="px-2 py-2">{fila(e)}</div>}
      />
      {!eventos.length && general && (
        <div className="mt-2 rounded-lg bg-gray-900/40 px-3 py-2.5 text-sm leading-snug text-gray-300">
          <p>
            No hay torneos grandes en curso.
            {general.proximo && general.ultimoNombre && ` Próximo: ${general.ultimoNombre}, desde el ${diaTexto(general.proximo, ahora).toLowerCase()} a las ${horaAR(general.proximo)}.`}
          </p>
          {general.calendario && (
            <a
              href={general.calendario}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center font-semibold text-emerald-300 underline underline-offset-2"
            >
              Ver transmisiones en Lichess&nbsp;<span aria-hidden="true">&#8599;&#xFE0E;</span>
            </a>
          )}
        </div>
      )}
    </>
  );
}
