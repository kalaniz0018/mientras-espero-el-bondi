import { useState } from "react";
import { ESTADO_TEXTO, diaTexto, haceTexto, horaAR, type Evento, type Participante } from "./datosDeportes";

function Escudo({ equipo }: { equipo: Participante }) {
  const [fallo, setFallo] = useState(false);
  if (equipo.logo && !fallo) {
    return (
      <img
        src={equipo.logo}
        alt=""
        width={36}
        height={36}
        loading="lazy"
        decoding="async"
        draggable={false}
        onError={() => setFallo(true)}
        className="h-9 w-9 shrink-0 object-contain"
      />
    );
  }
  return (
    <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gray-700 font-bold text-white">
      {equipo.corto.charAt(0)}
    </span>
  );
}

function Equipo({ equipo, terminado }: { equipo: Participante; terminado: boolean }) {
  const perdio = terminado && !equipo.ganador;
  return (
    <div className="flex min-w-0 flex-col items-center gap-1 text-center">
      <Escudo equipo={equipo} />
      <span
        title={equipo.nombre}
        className={`line-clamp-2 w-full break-words text-sm leading-tight ${perdio ? "text-gray-300" : "font-semibold text-white"}`}
      >
        {equipo.corto}
      </span>
    </div>
  );
}


function Estado({ evento }: { evento: Evento }) {
  if (evento.estado === "previa") return <span className="font-semibold text-gray-200">{horaAR(evento.fecha)}</span>;
  if (evento.estado === "en_juego") {
    return (
      <span className="flex items-center gap-1.5 font-semibold text-red-300">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-red-400" />
        En juego
      </span>
    );
  }
  return <span>{ESTADO_TEXTO[evento.estado]}</span>;
}

function Marcador({ evento, generado, ahora }: { evento: Evento; generado: string; ahora: number }) {
  const [local, visitante] = evento.participantes;
  if (local.marcador == null || visitante.marcador == null) {
    return <span className="px-1 text-sm font-semibold text-gray-400">vs</span>;
  }
  return (
    <div className="flex flex-col items-center">
      <span className="whitespace-nowrap text-2xl font-extrabold tabular-nums leading-none">
        {local.marcador}
        <span className="px-1 text-gray-500">-</span>
        {visitante.marcador}
      </span>
      {local.penales != null && visitante.penales != null && (
        <span className="mt-1 whitespace-nowrap text-xs text-gray-400">Penales {local.penales}-{visitante.penales}</span>
      )}
      {evento.estado === "en_juego" && (
        <span className="mt-1 whitespace-nowrap text-xs text-gray-400">{haceTexto(generado, ahora)}</span>
      )}
    </div>
  );
}

export function Encuentro({ evento, liga, generado, ahora }: { evento: Evento; liga: string; generado: string; ahora: number }) {
  const [local, visitante] = evento.participantes;
  const terminado = evento.estado === "terminado";
  return (
    <>
      <div className="flex items-center justify-between gap-2 text-xs text-gray-400">
        <span className="min-w-0 truncate">{liga} · {diaTexto(evento.fecha, ahora)}</span>
        <span className="shrink-0">
          <Estado evento={evento} />
        </span>
      </div>
      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
        <Equipo equipo={local} terminado={terminado} />
        <Marcador evento={evento} generado={generado} ahora={ahora} />
        <Equipo equipo={visitante} terminado={terminado} />
      </div>
    </>
  );
}

export function Goles({ evento }: { evento: Evento }) {
  const goles = evento.detalle.filter((d) => d.tipo === "gol");
  if (goles.length === 0) {
    return (
      <p className="mt-2 text-sm text-gray-400">
        {evento.estado === "en_juego" ? "Todavía sin goles." : "Sin goles."}
      </p>
    );
  }
  const nombre = (id: string | null) => evento.participantes.find((p) => p.id === id)?.corto ?? "";
  return (
    <ul className="mt-2 space-y-1.5 rounded-lg bg-gray-900/50 p-3 text-sm">
      {goles.map((g, i) => (
        <li key={i} className="flex gap-2">
          <span className="w-10 shrink-0 tabular-nums text-gray-400">{g.minuto ?? "?"}</span>
          <span className="min-w-0 break-words">
            <span aria-hidden="true">⚽ </span>
            {g.jugador ?? "Gol"}
            {g.extra && <span className="text-gray-400"> ({g.extra})</span>}
            {nombre(g.participante) && <span className="text-gray-400"> · {nombre(g.participante)}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
