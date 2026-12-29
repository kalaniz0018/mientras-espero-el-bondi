import { spawn } from "node:child_process";
import { readdir } from "node:fs/promises";
import { basename } from "node:path";
import { completar, consultadoHace, guardar, traerPrevio } from "./previo.mjs";

const CARPETA = process.argv.find((a) => a.startsWith("--carpeta="))?.slice(10) ?? "public";
const EXTRA = process.argv.includes("--estricto") ? ["--estricto"] : [];
const PREVIO = process.argv.find((a) => a.startsWith("--previo="))?.slice(9);
// Cada cuánto se vuelve a consultar, como mínimo. Solo ajedrez: Lichess limita los pedidos.
const ESPERA_MS = { ajedrez: 60 * 60_000 };

const deportes = (await readdir("scripts/deportes"))
  .filter((f) => f.endsWith(".mjs"))
  .sort()
  .map((f) => {
    const id = basename(f, ".mjs");
    const archivo = CARPETA + "/" + id + ".json";
    return { id, archivo, nombre: "Deportes: " + id, comando: ["scripts/deportes/" + f, archivo, ...EXTRA] };
  });

const TODAS = [
  { nombre: "Noticias", comando: ["scripts/fetch-news.mjs", "public/news.json"] },
  { nombre: "Descuentos", comando: ["scripts/fetch-promos.mjs", "public/promos.json"] },
  ...deportes,
];

const TAREAS = process.argv.includes("deportes") ? deportes : TODAS;

const correr = (comando) =>
  new Promise((resolver) => {
    const proceso = spawn(process.execPath, comando, { stdio: "inherit" });
    proceso.on("close", (codigo) => resolver(codigo === 0));
    proceso.on("error", () => resolver(false));
  });

const fallaron = [];
for (const tarea of TAREAS) {
  console.log(`\n=== ${tarea.nombre} ===`);
  const previo = PREVIO && tarea.id ? await traerPrevio(`${PREVIO}/${tarea.id}.json`) : null;
  if (previo && consultadoHace(previo) < (ESPERA_MS[tarea.id] ?? 0)) {
    await guardar(tarea.archivo, previo);
    console.log(`Uso los datos publicados (${previo.generado}), todavía no toca consultar.`);
    continue;
  }
  const corrio = await correr(tarea.comando);
  if (!corrio) fallaron.push(tarea.nombre);
  if (previo) await completar(tarea.archivo, previo, corrio);
}

console.log("\n=== Resumen ===");
for (const tarea of TAREAS) console.log(`${fallaron.includes(tarea.nombre) ? "FALLÓ" : "OK   "} ${tarea.nombre}`);
if (fallaron.length) {
  console.error(`\nFallaron: ${fallaron.join(", ")}. Los demás terminaron bien.`);
  process.exit(1);
}
