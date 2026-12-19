import { FUENTE_ESPN, escribir, espn, estadoDe, eventosPorDia, recorrer, salidaPedida, situacion, texto, ventana } from "./lib/comun.mjs";

const OUT = salidaPedida("public/basquet.json");

const LIGAS = [
  { id: "nba", nombre: "NBA", calendario: "https://www.nba.com/schedule" },
  { id: "fiba", nombre: "FIBA", calendario: "https://www.fiba.basketball/en/events" },
];

const ORDINAL = ["", "1er", "2do", "3er", "4to"];

function momento(status, estado) {
  const periodo = Number(status?.period ?? 0);
  const nombre = String(status?.type?.name ?? "");
  if (estado === "terminado") return periodo > 4 ? "Con suplementario" : null;
  if (estado !== "en_juego") return null;
  if (/HALFTIME/.test(nombre)) return "Entretiempo";
  if (periodo > 4) return "Suplementario";
  if (!periodo) return null;
  return (/END_PERIOD/.test(nombre) ? "Fin del " : "") + ORDINAL[periodo] + " cuarto";
}

function convertir(evento, liga) {
  const competencia = evento.competitions?.[0];
  const equipos = competencia?.competitors ?? [];
  if (equipos.length !== 2 || !evento.date) return null;
  const status = evento.status ?? competencia.status;
  const estado = estadoDe(status);
  const ordenados = [...equipos].sort((a, b) => (a.homeAway === "home" ? -1 : 1) - (b.homeAway === "home" ? -1 : 1));
  return {
    id: `${liga.id}-${evento.id}`,
    competencia: liga.id,
    fecha: new Date(evento.date).toISOString(),
    estado,
    momento: momento(status, estado),
    participantes: ordenados.map((c) => ({
      id: String(c.team?.id ?? c.id ?? ""),
      nombre: texto(c.team?.displayName) ?? "Sin nombre",
      corto: texto(c.team?.shortDisplayName) ?? texto(c.team?.displayName) ?? "Sin nombre",
      logo: texto(c.team?.logo),
      local: c.homeAway === "home",
      marcador: estado === "previa" || estado === "postergado" ? null : texto(String(c.score ?? "")),
      penales: null,
      ganador: c.winner === true,
      nota: texto(c.records?.find((r) => r.type === "total")?.summary),
      parciales: estado === "previa" ? [] : (c.linescores ?? []).map((l) => Number(l.value ?? 0)),
    })),
    detalle: [],
    url: texto(evento.links?.find((l) => l.rel?.includes("summary") || l.rel?.includes("live"))?.href) ?? null,
  };
}

const v = ventana();
const { competencias, eventos } = await recorrer(LIGAS, async (liga) => {
  const ruta = `basketball/${liga.id}/scoreboard`;
  const { eventos } = await eventosPorDia(ruta, v);
  const lista = eventos.map((e) => convertir(e, liga)).filter(Boolean);
  const extra = lista.length ? {} : situacion(await espn(ruta), v);
  return { eventos: lista, extra };
});

await escribir(OUT, {
  version: 1,
  deporte: "basquet",
  generado: new Date().toISOString(),
  fuente: FUENTE_ESPN,
  desde: v.desde,
  hasta: v.hasta,
  competencias,
  eventos,
});
