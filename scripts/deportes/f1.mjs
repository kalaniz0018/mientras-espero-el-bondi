import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { ESTRICTO, enVentana, espn, salidaPedida, texto, ventana } from "./lib/comun.mjs";

const OUT = salidaPedida("public/f1.json");
const JOLPICA = "https://api.jolpi.ca/ergast/f1/";
const UA = "mientras-espero-el-bondi/1.0 (lector de resultados; +https://github.com/kalaniz0018/mientras-espero-el-bondi)";

async function jolpica(ruta) {
  const res = await fetch(JOLPICA + ruta, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Jolpica HTTP ${res.status}`);
  const datos = await res.json();
  if (!datos?.MRData) throw new Error("Jolpica: respuesta inesperada");
  return datos.MRData;
}

const sinTildes = (s = "") => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const nombreCarrera = (s = "") => s.replace(/^(.*) Grand Prix$/, "GP de $1");
const cuando = (d) => (d?.date ? new Date(`${d.date}T${d.time ?? "00:00:00Z"}`).toISOString() : null);

const SESIONES = [
  ["FirstPractice", "Práctica 1"],
  ["SecondPractice", "Práctica 2"],
  ["ThirdPractice", "Práctica 3"],
  ["SprintQualifying", "Clasificación sprint"],
  ["Sprint", "Sprint"],
  ["Qualifying", "Clasificación"],
];

async function banderas() {
  try {
    const datos = await espn("racing/f1/scoreboard");
    const mapa = new Map();
    for (const e of datos.events)
      for (const c of e.competitions ?? [])
        for (const p of c.competitors ?? []) {
          const nombre = texto(p.athlete?.displayName);
          if (nombre && p.athlete?.flag?.href) mapa.set(sinTildes(nombre.split(" ").pop()), { href: p.athlete.flag.href, pais: texto(p.athlete.flag.alt) });
        }
    return mapa;
  } catch (err) {
    console.log(`      Banderas de ESPN: ${err?.message ?? err}`);
    return new Map();
  }
}

function carreraAEvento(r, ahora, flags = new Map()) {
  const fecha = cuando(r);
  const podio = (r.Results ?? []).slice(0, 3).map((x) => ({
    id: x.Driver.driverId,
    nombre: `${x.Driver.givenName} ${x.Driver.familyName}`,
    corto: x.Driver.familyName,
    logo: flags.get(sinTildes(x.Driver.familyName))?.href ?? null,
    local: false,
    marcador: null,
    penales: null,
    ganador: x.position === "1",
    nota: x.position,
  }));
  return {
    id: `f1-${r.season}-${r.round}`,
    competencia: "f1",
    fecha,
    estado: r.Results?.length ? "terminado" : Date.parse(fecha) > ahora ? "previa" : "en_juego",
    momento: null,
    torneo: { nombre: nombreCarrera(r.raceName), ronda: `Fecha ${r.round}`, lugar: [r.Circuit?.Location?.locality, r.Circuit?.Location?.country].filter(Boolean).join(", ") },
    participantes: podio,
    detalle: [...SESIONES.filter(([k]) => r[k]).map(([k, n]) => ({ tipo: "sesion", nombre: n, fecha: cuando(r[k]) })), { tipo: "sesion", nombre: "Carrera", fecha }],
    url: texto(r.url),
  };
}

async function main() {
  const v = ventana(2, 6);
  const ahora = Date.now();
  const salida = {
    version: 1,
    deporte: "f1",
    generado: new Date().toISOString(),
    fuente: { nombre: "Jolpica F1 y ESPN", url: "https://api.jolpi.ca/" },
    desde: v.desde,
    hasta: v.hasta,
    competencias: [],
    eventos: [],
    tablas: null,
  };
  const comp = { id: "f1", nombre: "Fórmula 1" };
  try {
    const temporada = await jolpica("current.json?limit=40");
    const carreras = temporada.RaceTable.Races ?? [];
    const anio = Number(temporada.RaceTable.season);
    const pilotos = (await jolpica("current/driverstandings.json?limit=40")).StandingsTable.StandingsLists[0];
    const equipos = (await jolpica("current/constructorstandings.json?limit=40")).StandingsTable.StandingsLists[0];
    const ultima = (await jolpica("current/last/results.json")).RaceTable.Races[0] ?? null;
    const flags = await banderas();
    const rondaTabla = Number(pilotos?.round ?? 0);
    const terminada = carreras.length > 0 && rondaTabla === carreras.length && Date.parse(cuando(carreras[carreras.length - 1])) < ahora;
    const proxima = carreras.find((r) => Date.parse(cuando(r)) > ahora - 3 * 3_600_000) ?? null;

    for (const r of carreras) {
      const fecha = cuando(r);
      if (fecha && enVentana(fecha, v)) salida.eventos.push(carreraAEvento(ultima?.round === r.round ? ultima : r, ahora, flags));
    }

    salida.tablas = {
      temporada: anio,
      ronda: rondaTabla,
      total: carreras.length,
      terminada,
      pilotos: (pilotos?.DriverStandings ?? []).map((d) => {
        const bandera = flags.get(sinTildes(d.Driver.familyName));
        return {
          posicion: Number(d.position ?? d.positionText),
          nombre: `${d.Driver.givenName} ${d.Driver.familyName}`,
          corto: d.Driver.familyName,
          equipo: d.Constructors?.map((c) => c.name).pop() ?? "",
          puntos: Number(d.points),
          victorias: Number(d.wins),
          bandera: bandera?.href ?? null,
          pais: bandera?.pais ?? null,
          argentino: d.Driver.nationality === "Argentine",
        };
      }),
      equipos: (equipos?.ConstructorStandings ?? []).map((c) => ({
        posicion: Number(c.position ?? c.positionText),
        nombre: c.Constructor.name,
        puntos: Number(c.points),
        victorias: Number(c.wins),
      })),
      ultimaCarrera: ultima ? carreraAEvento(ultima, ahora, flags) : null,
    };
    salida.competencias.push({
      ...comp,
      ok: true,
      calendario: `https://www.formula1.com/en/racing/${terminada ? anio + 1 : anio}`,
      ultimo: ultima ? cuando(ultima) : null,
      ultimoNombre: ultima ? nombreCarrera(ultima.raceName) : null,
      proximo: proxima && !salida.eventos.length ? cuando(proxima) : null,
      terminada,
    });
    console.log(`OK    Fórmula 1: temporada ${anio}, fecha ${rondaTabla} de ${carreras.length}, ${salida.eventos.length} carreras en la ventana, ${flags.size} banderas`);
  } catch (err) {
    salida.competencias.push({ ...comp, ok: false, error: String(err?.message ?? err) });
    console.log(`FALLA Fórmula 1: ${err?.message ?? err}`);
  }
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(salida));
  console.log(`Escribí ${OUT}`);
  if (ESTRICTO && salida.competencias.some((c) => !c.ok)) process.exit(1);
}

main();
