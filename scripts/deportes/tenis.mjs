import { FUENTE_ESPN, enVentana, escribir, espn, estadoDe, recorrer, salidaPedida, texto, ventana } from "./lib/comun.mjs";

const OUT = salidaPedida("public/tenis.json");

const CIRCUITOS = [
  { id: "atp", nombre: "ATP", calendario: "https://www.atptour.com/es/tournaments" },
  { id: "wta", nombre: "WTA", calendario: "https://www.wtatennis.com/tournaments" },
];

const RONDAS = {
  Final: "Final",
  Semifinal: "Semifinal",
  Quarterfinal: "Cuartos de final",
  "Round of 16": "Octavos de final",
  "Round 1": "1ª ronda",
  "Round 2": "2ª ronda",
  "Round 3": "3ª ronda",
  "Round 4": "4ª ronda",
  "Group Stage": "Fase de grupos",
  "Qualifying Final": "Clasificación",
  "Qualifying Round 1": "Clasificación",
  "Qualifying Round 2": "Clasificación",
};

const lugar = (evento) => texto(evento.venue?.displayName)?.split(",").slice(-2).join(",").trim() ?? null;

function convertir(c, evento, circuito) {
  const jugadores = (c.competitors ?? []).filter((j) => j.athlete);
  if (jugadores.length !== 2 || !c.date) return null;
  const estado = estadoDe(c.status);
  const ordenados = [...jugadores].sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
  const ronda = texto(c.round?.displayName);
  return {
    id: `${circuito.id}-${c.id}`,
    competencia: circuito.id,
    fecha: new Date(c.date).toISOString(),
    estado,
    momento: null,
    torneo: { nombre: texto(evento.name) ?? "", ronda: ronda ? RONDAS[ronda] ?? ronda : null, lugar: lugar(evento) },
    participantes: ordenados.map((j) => ({
      id: String(j.id ?? ""),
      nombre: texto(j.athlete.displayName) ?? "Sin nombre",
      corto: texto(j.athlete.shortName) ?? texto(j.athlete.displayName) ?? "Sin nombre",
      logo: texto(j.athlete.flag?.href),
      pais: texto(j.athlete.flag?.alt),
      local: j.homeAway === "home",
      marcador: null,
      penales: null,
      ganador: j.winner === true,
      nota: j.curatedRank?.current ? String(j.curatedRank.current) : null,
      sets: (j.linescores ?? []).map((s) => ({
        games: Number(s.value ?? 0),
        tiebreak: s.tiebreak != null ? Number(s.tiebreak) : null,
        gano: s.winner === true,
      })),
    })),
    detalle: [],
    url: texto(evento.links?.find((l) => l.rel?.includes("summary"))?.href) ?? null,
  };
}

const v = ventana();
const { competencias, eventos } = await recorrer(CIRCUITOS, async (circuito) => {
  const datos = await espn(`tennis/${circuito.id}/scoreboard`);
  const lista = [];
  const torneos = [];
  for (const evento of datos.events) {
    const fechas = (evento.groupings ?? []).flatMap((g) => (g.competitions ?? []).map((c) => c.date)).filter(Boolean).sort();
    torneos.push({ nombre: texto(evento.name), hasta: fechas[fechas.length - 1] ?? evento.date });
    for (const g of evento.groupings ?? []) {
      if (!/singles/.test(g.grouping?.slug ?? "")) continue;
      for (const c of g.competitions ?? []) {
        const e = convertir(c, evento, circuito);
        if (e && enVentana(e.fecha, v)) lista.push(e);
      }
    }
  }
  const extra = {};
  if (!lista.length) {
    const ultimo = torneos.filter((t) => t.hasta).sort((a, b) => a.hasta.localeCompare(b.hasta)).pop();
    extra.ultimo = ultimo ? new Date(ultimo.hasta).toISOString() : null;
    extra.ultimoNombre = ultimo?.nombre ?? null;
    extra.proximo = null;
    extra.terminada = false;
  }
  return { eventos: lista, extra };
});

await escribir(OUT, {
  version: 1,
  deporte: "tenis",
  generado: new Date().toISOString(),
  fuente: FUENTE_ESPN,
  desde: v.desde,
  hasta: v.hasta,
  competencias,
  eventos,
});
