import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const args = process.argv.slice(2);
const OUT = args.find((a) => !a.startsWith("--")) ?? "public/futbol.json";
const ESTRICTO = args.includes("--estricto");
const TIMEOUT_MS = 20_000;
const DIAS_ATRAS = 2;
const DIAS_ADELANTE = 5;
const PAUSA_MS = 150;
const UA = "mientras-espero-el-bondi/1.0 (lector de resultados; +https://github.com/kalaniz0018/mientras-espero-el-bondi)";

const HOSTS = ["https://site.api.espn.com", "https://site.web.api.espn.com"];

const LIGAS = [
  { id: "arg.1", nombre: "Liga Profesional" },
  { id: "arg.copa", nombre: "Copa Argentina" },
  { id: "conmebol.libertadores", nombre: "Libertadores" },
  { id: "conmebol.sudamericana", nombre: "Sudamericana" },
  { id: "eng.1", nombre: "Premier League" },
  { id: "esp.1", nombre: "LaLiga" },
];

const zona = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit",
});
const diaAR = (ms) => zona.format(new Date(ms)).replaceAll("-", "");
const ahora = Date.now();
const DIAS = Array.from({ length: DIAS_ATRAS + DIAS_ADELANTE + 1 }, (_, i) => diaAR(ahora + (i - DIAS_ATRAS) * 86_400_000));
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedir(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const cuerpo = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 120);
    throw new Error(`HTTP ${res.status}${cuerpo ? " " + cuerpo : ""}`);
  }
  return res.json();
}

async function leerDia(liga, dia) {
  const errores = [];
  for (const host of HOSTS) {
    const url = `${host}/apis/site/v2/sports/soccer/${liga.id}/scoreboard?dates=${dia}&limit=100`;
    try {
      const datos = await pedir(url);
      if (!Array.isArray(datos?.events)) throw new Error("respuesta sin partidos");
      return datos.events;
    } catch (err) {
      errores.push(`${new URL(host).host}: ${err?.message ?? err}`);
    }
  }
  throw new Error(errores.join(" · "));
}

async function leerLiga(liga) {
  const eventos = new Map();
  const errores = [];
  for (const dia of DIAS) {
    try {
      for (const e of await leerDia(liga, dia)) if (e?.id) eventos.set(String(e.id), e);
    } catch (err) {
      errores.push(`${dia}: ${err?.message ?? err}`);
    }
    await pausa(PAUSA_MS);
  }
  if (errores.length === DIAS.length) throw new Error(errores[0]);
  if (errores.length) console.log(`      ${liga.nombre}: fallaron ${errores.length} de ${DIAS.length} días (${errores[0]})`);
  return [...eventos.values()];
}

function estadoDe(status) {
  const tipo = status?.type ?? {};
  const nombre = String(tipo.name ?? "");
  if (/POSTPONED/.test(nombre)) return "postergado";
  if (/CANCEL|ABANDON|FORFEIT/.test(nombre)) return "suspendido";
  if (tipo.state === "in") return "en_juego";
  if (tipo.state === "post" || tipo.completed) return "terminado";
  return "previa";
}

const texto = (x) => (typeof x === "string" && x.trim() ? x.trim() : null);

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
    participantes: ordenados.map((c) => ({
      id: String(c.team?.id ?? c.id ?? ""),
      nombre: texto(c.team?.displayName) ?? texto(c.team?.name) ?? "Sin nombre",
      corto: texto(c.team?.shortDisplayName) ?? texto(c.team?.displayName) ?? "Sin nombre",
      logo: texto(c.team?.logo) ?? texto(c.team?.logos?.[0]?.href),
      local: c.homeAway === "home",
      marcador: estado === "previa" || estado === "postergado" ? null : texto(String(c.score ?? "")),
      penales: c.shootoutScore != null ? String(c.shootoutScore) : null,
      ganador: c.winner === true,
    })),
    detalle: estado === "previa" ? [] : goles(competencia),
    url: texto(evento.links?.find((l) => l.rel?.includes("summary"))?.href) ?? null,
  };
}

async function main() {
  const salida = {
    version: 1,
    deporte: "futbol",
    generado: new Date().toISOString(),
    fuente: { nombre: "ESPN", url: "https://www.espn.com.ar/futbol/" },
    desde: DIAS[0],
    hasta: DIAS[DIAS.length - 1],
    competencias: [],
    eventos: [],
  };
  for (const liga of LIGAS) {
    try {
      const eventos = (await leerLiga(liga)).map((e) => convertir(e, liga)).filter(Boolean);
      salida.eventos.push(...eventos);
      salida.competencias.push({ ...liga, ok: true });
      console.log(`OK    ${liga.nombre}: ${eventos.length} partidos`);
    } catch (err) {
      salida.competencias.push({ ...liga, ok: false, error: String(err?.message ?? err) });
      console.log(`FALLA ${liga.nombre}: ${err?.message ?? err}`);
    }
  }
  salida.eventos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(salida));
  console.log(`Escribí ${OUT} (${salida.eventos.length} partidos, del ${salida.desde} al ${salida.hasta})`);
  const fallas = salida.competencias.filter((c) => !c.ok);
  if (ESTRICTO && fallas.length) {
    console.error(`No respondieron: ${fallas.map((c) => c.nombre).join(", ")}`);
    process.exit(1);
  }
}

main();
