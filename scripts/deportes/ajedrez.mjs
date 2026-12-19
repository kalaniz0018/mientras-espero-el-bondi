import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { ESTRICTO, pausa, salidaPedida, texto, ventana } from "./lib/comun.mjs";

const OUT = salidaPedida("public/ajedrez.json");
const LICHESS = "https://lichess.org";
const UA = "mientras-espero-el-bondi/1.0 (lector de transmisiones; +https://github.com/kalaniz0018/mientras-espero-el-bondi)";
const MAX_TORNEOS = 4;
const MAX_PARTIDAS = 8;
const TIER_MINIMO = 4;

async function lichess(ruta) {
  const res = await fetch(LICHESS + ruta, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Lichess HTTP ${res.status}`);
  return res.json();
}

const presencial = (t) => {
  const lugar = texto(t.tour?.info?.location);
  return !!lugar && !/lichess|chess\.com|tcec|online/i.test(lugar);
};

const nombreJugador = (s = "") => {
  const [apellido, nombre] = s.split(",").map((x) => x.trim());
  return nombre ? `${nombre} ${apellido}` : apellido;
};

const ronda = (s = "") => s.replace(/^Round\s+/i, "Ronda ").replace(/^Game\s+/i, "Partida ");

const marcador = (status, blancas) => {
  if (status === "1-0") return blancas ? "1" : "0";
  if (status === "0-1") return blancas ? "0" : "1";
  if (status === "½-½" || status === "1/2-1/2") return "½";
  return null;
};

function partida(g, torneo, r) {
  const jugadores = g.players ?? [];
  if (jugadores.length !== 2) return null;
  const termino = g.status && g.status !== "*";
  const estado = termino ? "terminado" : r.ongoing ? "en_juego" : r.finished ? "sin_dato" : "previa";
  return {
    id: `${torneo.tour.id}-${g.id}`,
    competencia: torneo.tour.id,
    fecha: new Date(r.startsAt ?? Date.now()).toISOString(),
    estado,
    momento: null,
    torneo: { nombre: texto(torneo.tour.name) ?? "", ronda: ronda(r.name), lugar: texto(torneo.tour.info?.location) },
    participantes: jugadores.map((p, i) => ({
      id: String(p.fideId ?? p.name ?? i),
      nombre: nombreJugador(p.name),
      corto: nombreJugador(p.name),
      logo: null,
      pais: texto(p.fed),
      local: i === 0,
      marcador: termino ? marcador(g.status, i === 0) : null,
      penales: null,
      ganador: marcador(g.status, i === 0) === "1",
      nota: [texto(p.title), p.rating ? String(p.rating) : null].filter(Boolean).join(" ") || null,
    })),
    detalle: [],
    url: `${r.url ?? torneo.tour.url}/${g.id}`,
  };
}

async function main() {
  const v = ventana(0, 0);
  const salida = {
    version: 1,
    deporte: "ajedrez",
    generado: new Date().toISOString(),
    fuente: { nombre: "Lichess", url: "https://lichess.org/broadcast" },
    desde: v.desde,
    hasta: v.hasta,
    competencias: [],
    eventos: [],
  };
  const comp = { id: "ajedrez", nombre: "Torneos grandes", calendario: "https://lichess.org/broadcast" };
  try {
    const top = await lichess("/api/broadcast/top?page=1");
    const grandes = (top.active ?? []).filter((t) => (t.tour?.tier ?? 0) >= TIER_MINIMO && presencial(t));
    const argentino = (t) => (/argentina|caba|buenos aires/i.test(t.tour.info?.location ?? "") ? 0 : 1);
    const enCurso = grandes
      .filter((t) => (t.tour.dates?.[0] ?? Infinity) <= Date.now())
      .sort((a, b) => argentino(a) - argentino(b) || (b.tour.tier ?? 0) - (a.tour.tier ?? 0))
      .slice(0, MAX_TORNEOS);
    const futuros = grandes.filter((t) => (t.tour.dates?.[0] ?? 0) > Date.now()).sort((a, b) => a.tour.dates[0] - b.tour.dates[0]);
    for (const t of enCurso) {
      const actual = t.round?.ongoing || t.round?.finished ? t.round : t.roundToLink ?? t.round;
      if (!actual?.id) continue;
      const datos = await lichess(`/api/broadcast/-/-/${actual.id}`);
      const r = { ...actual, ...datos.round };
      const partidas = (datos.games ?? []).slice(0, MAX_PARTIDAS).map((g) => partida(g, t, r)).filter(Boolean);
      salida.eventos.push(...partidas);
      salida.competencias.push({ id: t.tour.id, nombre: texto(t.tour.name), ok: true, calendario: t.tour.url });
      await pausa(500);
    }
    const proximo = futuros[0];
    salida.competencias.push({
      ...comp,
      ok: true,
      proximo: proximo ? new Date(proximo.tour.dates[0]).toISOString() : null,
      ultimoNombre: proximo ? texto(proximo.tour.name) : null,
      terminada: false,
    });
    console.log(`OK    Ajedrez: ${enCurso.length} torneos grandes en curso, ${salida.eventos.length} partidas${proximo ? `, próximo: ${proximo.tour.name}` : ""}`);
  } catch (err) {
    salida.competencias.push({ ...comp, ok: false, error: String(err?.message ?? err) });
    console.log(`FALLA Ajedrez: ${err?.message ?? err}`);
  }
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(salida));
  console.log(`Escribí ${OUT}`);
  if (ESTRICTO && salida.competencias.some((c) => !c.ok)) process.exit(1);
}

main();
