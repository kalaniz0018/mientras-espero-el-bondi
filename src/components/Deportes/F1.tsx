import { useState } from "react";
import { Panel } from "../UI/Panel";
import { Escudo } from "./Comun";
import { Estado } from "./Partido";
import { diaMes, diaTexto, horaAR, type DatosDeporte, type Evento, type PilotoF1, type TablasF1 } from "./datosDeportes";

const TOPE = 5;

function Bandera({ piloto }: { piloto: PilotoF1 }) {
  return (
    <span className="flex w-5 shrink-0 justify-center" title={piloto.pais ?? undefined}>
      <Escudo equipo={{ id: piloto.corto, nombre: piloto.nombre, corto: piloto.corto, logo: piloto.bandera, local: false, marcador: null, penales: null, ganador: false }} chico />
    </span>
  );
}

function FilaPiloto({ piloto }: { piloto: PilotoF1 }) {
  return (
    <li
      className={`flex items-center gap-2 rounded-lg px-2 py-2 ${piloto.argentino ? "bg-sky-400/10 ring-1 ring-sky-300/40" : ""}`}
    >
      <span className="w-6 shrink-0 text-right text-sm font-bold tabular-nums text-gray-400">{piloto.posicion}</span>
      <Bandera piloto={piloto} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-white" title={piloto.nombre}>{piloto.nombre}</span>
        <span className="block truncate text-xs text-gray-400">{piloto.equipo}</span>
      </span>
      <span className="shrink-0 text-sm font-bold tabular-nums">{piloto.puntos} <span className="text-xs font-normal text-gray-400">pts</span></span>
    </li>
  );
}

function FilaEquipo({ equipo }: { equipo: TablasF1["equipos"][number] }) {
  return (
    <li className="flex min-h-[44px] items-center gap-2 px-2 py-2">
      <span className="w-6 shrink-0 text-right text-sm font-bold tabular-nums text-gray-400">{equipo.posicion}</span>
      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{equipo.nombre}</span>
      <span className="shrink-0 text-sm font-bold tabular-nums">{equipo.puntos} <span className="text-xs font-normal text-gray-400">pts</span></span>
    </li>
  );
}

function Carrera({ evento, ahora }: { evento: Evento; ahora: number }) {
  const sesiones = evento.detalle.filter((d) => d.tipo === "sesion" && d.fecha);
  return (
    <div className="mt-2 rounded-lg bg-gray-900/40 px-3 py-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-semibold leading-tight">{evento.torneo?.nombre}</p>
          <p className="text-xs text-gray-400">{[evento.torneo?.ronda, evento.torneo?.lugar].filter(Boolean).join(" · ")}</p>
        </div>
        <span className="shrink-0 text-xs text-gray-400">
          <Estado evento={evento} />
        </span>
      </div>
      {evento.participantes.length > 0 ? (
        <ol className="mt-2 space-y-1 text-sm">
          {evento.participantes.map((p) => (
            <li key={p.id} className="flex items-center gap-2">
              <span className="w-5 text-right font-bold text-gray-400">{p.nota}</span>
              <Escudo equipo={p} chico />
              <span className="truncate">{p.nombre}</span>
            </li>
          ))}
        </ol>
      ) : (
        <ul className="mt-2 space-y-1 text-sm">
          {sesiones.map((s) => (
            <li key={s.nombre} className="flex justify-between gap-2">
              <span className="text-gray-300">{s.nombre}</span>
              <span className="shrink-0 tabular-nums">{diaTexto(s.fecha!, ahora)} {horaAR(s.fecha!)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function F1({ datos, ahora }: { datos: DatosDeporte; ahora: number }) {
  const [pestana, elegir] = useState<"pilotos" | "equipos">("pilotos");
  const [todos, verTodos] = useState(false);
  const tablas = datos.tablas;
  const comp = datos.competencias.find((c) => c.id === "f1");
  if (!tablas || !comp) return null;

  const campeon = tablas.terminada ? tablas.pilotos[0] : null;
  const ultima = tablas.ultimaCarrera;
  const primeros = tablas.pilotos.slice(0, TOPE);
  const argentinos = tablas.pilotos.filter((p) => p.argentino && p.posicion > TOPE);

  return (
    <>
      {datos.eventos.map((e) => (
        <Carrera key={e.id} evento={e} ahora={ahora} />
      ))}

      {!datos.eventos.length && (
        <div className="mt-2 rounded-lg bg-gray-900/40 px-3 py-2.5 text-sm leading-snug text-gray-300">
          {campeon && (
            <p className="font-semibold text-white">
              <span aria-hidden="true">🏆 </span>Campeón {tablas.temporada}: {campeon.nombre} ({campeon.equipo})
            </p>
          )}
          <p className={campeon ? "mt-1" : ""}>
            {tablas.terminada ? `Terminó la temporada ${tablas.temporada}.` : "No hay carreras estos días."}
            {ultima && ` Última carrera: ${ultima.torneo?.nombre}, ${diaMes(ultima.fecha)}.`}
            {ultima && ultima.participantes.length > 0 && ` Podio: ${ultima.participantes.map((p) => `${p.nota}. ${p.corto}`).join(", ")}.`}
            {comp.proximo
              ? ` Próxima carrera: ${diaTexto(comp.proximo, ahora)} ${horaAR(comp.proximo)}.`
              : tablas.terminada
                ? ` Todavía no tenemos el calendario ${tablas.temporada + 1}.`
                : ""}
          </p>
          {comp.calendario && (
            <a
              href={comp.calendario}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center font-semibold text-emerald-300 underline underline-offset-2"
            >
              Ver calendario en el sitio oficial&nbsp;<span aria-hidden="true">&#8599;&#xFE0E;</span>
            </a>
          )}
        </div>
      )}

      <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-gray-900/50 p-1" role="tablist" aria-label="Tabla de la F1">
        {(["pilotos", "equipos"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={pestana === t}
            onClick={() => elegir(t)}
            className="min-h-[44px] rounded-lg text-sm font-semibold text-gray-300 aria-selected:bg-gray-700 aria-selected:text-white"
          >
            {t === "pilotos" ? "Pilotos" : "Equipos"}
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-gray-400">
        Campeonato {tablas.temporada} · después de la fecha {tablas.ronda} de {tablas.total}
      </p>

      <div role="tabpanel">
        {pestana === "pilotos" ? (
          <ul className="mt-1 space-y-0.5">
            {primeros.map((p) => (
              <FilaPiloto key={p.nombre} piloto={p} />
            ))}
            {argentinos.length > 0 && (
              <li aria-hidden="true" className="px-2 text-center text-gray-500">···</li>
            )}
            {argentinos.map((p) => (
              <FilaPiloto key={p.nombre} piloto={p} />
            ))}
          </ul>
        ) : (
          <ul className="mt-1 divide-y divide-gray-700">
            {tablas.equipos.slice(0, TOPE).map((e) => (
              <FilaEquipo key={e.nombre} equipo={e} />
            ))}
          </ul>
        )}
      </div>

      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => verTodos(true)}
        className="mt-2 min-h-[44px] w-full rounded-lg bg-gray-700/60 text-sm font-semibold text-gray-100 transition hover:bg-gray-700"
      >
        Ver tabla completa ({pestana === "pilotos" ? tablas.pilotos.length : tablas.equipos.length})
      </button>

      {todos && (
        <Panel
          titulo={pestana === "pilotos" ? "Pilotos" : "Equipos"}
          subtitulo={`Campeonato ${tablas.temporada} · fecha ${tablas.ronda} de ${tablas.total}`}
          onCerrar={() => verTodos(false)}
        >
          {pestana === "pilotos" ? (
            <ul className="space-y-0.5">
              {tablas.pilotos.map((p) => (
                <FilaPiloto key={p.nombre} piloto={p} />
              ))}
            </ul>
          ) : (
            <ul className="divide-y divide-gray-700/70">
              {tablas.equipos.map((e) => (
                <FilaEquipo key={e.nombre} equipo={e} />
              ))}
            </ul>
          )}
          <p className="mt-3 px-2 text-xs text-gray-400">Fuente: {datos.fuente.nombre}</p>
        </Panel>
      )}
    </>
  );
}
