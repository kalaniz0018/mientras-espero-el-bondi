import { FUENTE_ESPN, escribir, espn, estadoDe, eventosPorDia, recorrer, salidaPedida, situacion, texto, ventana } from "./lib/comun.mjs";

const OUT = salidaPedida("public/futbol.json");

const LIGAS = [
  { id: "arg.1", nombre: "Liga Profesional", calendario: "https://www.ligaprofesional.ar/" },
  { id: "arg.copa", nombre: "Copa Argentina", calendario: "https://www.copaargentina.org/" },
  { id: "conmebol.libertadores", nombre: "Libertadores", calendario: "https://www.conmebol.com/libertadores/" },
  { id: "conmebol.sudamericana", nombre: "Sudamericana", calendario: "https://www.conmebol.com/sudamericana/" },
  { id: "eng.1", nombre: "Premier League", calendario: "https://www.premierleague.com/fixtures" },
  { id: "esp.1", nombre: "LaLiga", calendario: "https://www.laliga.com/laliga-easports/calendario" },
];

function goles(competencia) {
  return (competencia.details ?? [])
    .filter((d) => d?.scoringPlay)
    .map((d) => ({
      tipo: "gol",
      minuto: texto(d.clock?.displayValue),
      jugador: texto(d.athletesInvolved?.[0]?.displayName) ?? texto(d.athletesInvolved?.[0]?.shortName),
      participante: d.team?.id ? String(d.team.id) : null,
      extra: d.ownGoal ? "en contra" : d.penaltyKick ? "penal" : null,
    }));
}

function convertir(evento, liga) {
  const competencia = evento.competitions?.[0];
  const equipos = competencia?.competitors ?? [];
  if (equipos.length !== 2 || !evento.date) return null;
  const estado = estadoDe(evento.status ?? competencia.status);
  const ordenados = [...equipos].sort((a, b) => (a.homeAway === "home" ? -1 : 1) - (b.homeAway === "home" ? -1 : 1));
  return {
    id: `${liga.id}-${evento.id}`,
    competencia: liga.id,
    fecha: new Date(evento.date).toISOString(),
    estado,
    momento: null,
    participantes: ordenados.map((c) => ({
      id: String(c.team?.id ?? c.id ?? ""),
      nombre: texto(c.team?.displayName) ?? texto(c.team?.name) ?? "Sin nombre",
      corto: texto(c.team?.shortDisplayName) ?? texto(c.team?.displayName) ?? "Sin nombre",
      logo: texto(c.team?.logo) ?? texto(c.team?.logos?.[0]?.href),
      local: c.homeAway === "home",
      marcador: estado === "previa" || estado === "postergado" ? null : texto(String(c.score ?? "")),
      penales: c.shootoutScore != null ? String(c.shootoutScore) : null,
      ganador: c.winner === true,
      nota: null,
    })),
    detalle: estado === "previa" ? [] : goles(competencia),
    url: texto(evento.links?.find((l) => l.rel?.includes("summary"))?.href) ?? null,
  };
}

const v = ventana();
const { competencias, eventos } = await recorrer(LIGAS, async (liga) => {
  const ruta = `soccer/${liga.id}/scoreboard`;
  const { eventos } = await eventosPorDia(ruta, v);
  const lista = eventos.map((e) => convertir(e, liga)).filter(Boolean);
  const extra = lista.length ? {} : situacion(await espn(ruta), v);
  return { eventos: lista, extra };
});

await escribir(OUT, {
  version: 1,
  deporte: "futbol",
  generado: new Date().toISOString(),
  fuente: FUENTE_ESPN,
  desde: v.desde,
  hasta: v.hasta,
  competencias,
  eventos,
});
