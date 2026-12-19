import { FUENTE_ESPN, escribir, espn, estadoDe, eventosPorDia, recorrer, salidaPedida, situacion, texto, ventana } from "./lib/comun.mjs";

const OUT = salidaPedida("public/basquet.json");

const LIGA_NACIONAL = { id: "ln", nombre: "Liga Nacional", calendario: "https://www.laliganacional.com.ar/laliga/fixture" };
const LN = "https://www.laliganacional.com.ar";
const UA = "mientras-espero-el-bondi/1.0 (lector de resultados; +https://github.com/kalaniz0018/mientras-espero-el-bondi)";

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

const isoDia = (yyyymmdd) => `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
const sumar = (yyyymmdd, dias) => new Date(Date.parse(isoDia(yyyymmdd) + "T12:00:00-03:00") + dias * 86_400_000).toISOString().slice(0, 10);

async function fixtureLN(desde, hasta) {
  const res = await fetch(`${LN}/api/fixture/laliga?fechaInicio=${desde}&fechaFin=${hasta}`, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const datos = await res.json();
  if (!Array.isArray(datos?.partidos)) throw new Error("respuesta sin partidos");
  return datos.partidos;
}

const nombreLN = (s = "") =>
  s
    .toLowerCase()
    .replace(/(^|[\s(])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
    .replace(/\(([^)]+)\)/g, (_, x) => "(" + x.toUpperCase() + ")");

const fechaLN = (s) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})$/.exec(s ?? "");
  return m ? new Date(`${m[3]}-${m[2]}-${m[1]}T${m[4]}:${m[5]}:00-03:00`).toISOString() : null;
};

function convertirLN(p, ahora) {
  const fecha = fechaLN(p.fecha);
  if (!fecha) return null;
  const inicio = Date.parse(fecha);
  const local = Number(p.resultadoLocal ?? 0);
  const visitante = Number(p.resultadoVisitante ?? 0);
  const conTanteador = local > 0 || visitante > 0;
  const estado = inicio > ahora ? "previa" : ahora - inicio < 3 * 3_600_000 ? (conTanteador ? "en_juego" : "previa") : conTanteador ? "terminado" : "sin_dato";
  const equipo = (club, id, nombre, esLocal, puntos, rival) => ({
    id: String(id),
    nombre: nombreLN(nombre),
    corto: nombreLN(nombre),
    logo: `${LN}/escudos/${club}/${id}`,
    local: esLocal,
    marcador: estado === "en_juego" || estado === "terminado" ? String(puntos) : null,
    penales: null,
    ganador: estado === "terminado" && puntos > rival,
    nota: null,
    parciales: [],
  });
  return {
    id: `ln-${p.idEquipoLocal}-${p.idEquipoVisitante}-${fecha}`,
    competencia: "ln",
    fecha,
    estado,
    momento: null,
    participantes: [
      equipo(p.idClubLocal, p.idEquipoLocal, p.equipoLocal, true, local, visitante),
      equipo(p.idClubVisitante, p.idEquipoVisitante, p.equipoVisitante, false, visitante, local),
    ],
    detalle: [],
    url: p.idPartido ? `${LN}/laliga/partido/${encodeURIComponent(p.idPartido)}/${p.localRuta}-vs-${p.visitanteRuta}` : null,
  };
}

async function leerLigaNacional(v) {
  const ahora = Date.now();
  const lista = (await fixtureLN(isoDia(v.desde), isoDia(v.hasta))).map((p) => convertirLN(p, ahora)).filter(Boolean);
  if (lista.length) return { eventos: lista, extra: {} };
  const antes = (await fixtureLN(sumar(v.desde, -60), sumar(v.desde, -1))).map((p) => fechaLN(p.fecha)).filter(Boolean).sort();
  const despues = (await fixtureLN(sumar(v.hasta, 1), sumar(v.hasta, 90))).map((p) => fechaLN(p.fecha)).filter(Boolean).sort();
  return { eventos: [], extra: { ultimo: antes[antes.length - 1] ?? null, proximo: despues[0] ?? null, terminada: false } };
}

const v = ventana();
const ln = await recorrer([LIGA_NACIONAL], () => leerLigaNacional(v));
const espnLigas = await recorrer(LIGAS, async (liga) => {
  const ruta = `basketball/${liga.id}/scoreboard`;
  const { eventos } = await eventosPorDia(ruta, v);
  const lista = eventos.map((e) => convertir(e, liga)).filter(Boolean);
  const extra = lista.length ? {} : situacion(await espn(ruta), v);
  return { eventos: lista, extra };
});
const competencias = [...ln.competencias, ...espnLigas.competencias];
const eventos = [...ln.eventos, ...espnLigas.eventos];

await escribir(OUT, {
  version: 1,
  deporte: "basquet",
  generado: new Date().toISOString(),
  fuente: { nombre: "La Liga Nacional y ESPN", url: FUENTE_ESPN.url },
  desde: v.desde,
  hasta: v.hasta,
  competencias,
  eventos,
});
