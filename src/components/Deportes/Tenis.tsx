import { Escudo, ListaEventos, SinEventos } from "./Comun";
import { Estado } from "./Partido";
import { diaTexto, haceTexto, ordenar, type DatosDeporte, type Evento, type Participante } from "./datosDeportes";

function Jugador({ jugador, evento }: { jugador: Participante; evento: Evento }) {
  const terminado = evento.estado === "terminado";
  const destacado = !terminado || jugador.ganador;
  return (
    <div className="flex items-center gap-2">
      <span className="flex w-5 shrink-0 justify-center" title={jugador.pais ?? undefined}>
        <Escudo equipo={jugador} chico />
      </span>
      <span className={`min-w-0 flex-1 truncate text-sm ${destacado ? "font-semibold text-white" : "text-gray-300"}`} title={jugador.nombre}>
        {jugador.nota && <span className="mr-1 text-xs font-normal text-gray-400">({jugador.nota})</span>}
        {jugador.corto}
        {terminado && jugador.ganador && <span className="sr-only"> (ganó)</span>}
      </span>
      <span className="flex shrink-0 gap-1 tabular-nums">
        {(jugador.sets ?? []).map((s, i) => (
          <span
            key={i}
            className={`w-6 text-center text-base leading-none ${s.gano ? "font-bold text-white" : "text-gray-400"}`}
          >
            {s.games}
            {s.tiebreak != null && <sup className="ml-px text-[10px] font-normal text-gray-400">{s.tiebreak}</sup>}
          </span>
        ))}
      </span>
    </div>
  );
}

function Partido({ evento, circuito, generado, ahora }: { evento: Evento; circuito: string; generado: string; ahora: number }) {
  const linea = [circuito, evento.torneo?.ronda, diaTexto(evento.fecha, ahora)].filter(Boolean).join(" · ");
  return (
    <>
      <div className="flex items-center justify-between gap-2 text-xs text-gray-400">
        <span className="min-w-0 truncate">{linea}</span>
        <span className="shrink-0">
          <Estado evento={evento} />
        </span>
      </div>
      <div className="mt-2 space-y-1.5">
        {evento.participantes.map((j) => (
          <Jugador key={j.id} jugador={j} evento={evento} />
        ))}
      </div>
      {evento.estado === "en_juego" && <p className="mt-1 text-right text-xs text-gray-400">Marcador {haceTexto(generado, ahora)}</p>}
    </>
  );
}

export function Tenis({ datos, ahora }: { datos: DatosDeporte; ahora: number }) {
  const nombre = (id: string) => datos.competencias.find((c) => c.id === id)?.nombre ?? id;
  const eventos = ordenar(datos.eventos.filter((e) => e.participantes.length === 2), ahora);
  const conPartidos = new Set(eventos.map((e) => e.competencia));
  const sinPartidos = datos.competencias.filter((c) => c.ok && !conPartidos.has(c.id));
  const torneos = [...new Map(eventos.map((e) => [e.torneo?.nombre, e.torneo])).values()].filter(Boolean);
  const fila = (e: Evento) => <Partido evento={e} circuito={nombre(e.competencia)} generado={datos.generado} ahora={ahora} />;
  return (
    <>
      {torneos.length > 0 && (
        <p className="mt-2 text-sm text-gray-300">
          {torneos.map((t) => [t!.nombre, t!.lugar].filter(Boolean).join(" · ")).join(" / ")}
        </p>
      )}
      <ListaEventos
        eventos={eventos}
        titulo="Tenis"
        subtitulo={`${eventos.length} partidos de singles`}
        fuente={datos.fuente.nombre}
        fila={fila}
        filaPanel={(e) => <div className="px-2 py-2">{fila(e)}</div>}
      />
      <SinEventos competencias={sinPartidos} que="torneos" plegado={eventos.length > 0} />
    </>
  );
}
