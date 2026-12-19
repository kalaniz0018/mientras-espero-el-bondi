import { spawn } from "node:child_process";
import { readdir } from "node:fs/promises";
import { basename } from "node:path";

const CARPETA = process.argv.find((a) => a.startsWith("--carpeta="))?.slice(10) ?? "public";
const EXTRA = process.argv.includes("--estricto") ? ["--estricto"] : [];

const deportes = (await readdir("scripts/deportes"))
  .filter((f) => f.endsWith(".mjs"))
  .sort()
  .map((f) => ({
    nombre: "Deportes: " + basename(f, ".mjs"),
    comando: ["scripts/deportes/" + f, CARPETA + "/" + basename(f, ".mjs") + ".json", ...EXTRA],
  }));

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
  if (!(await correr(tarea.comando))) fallaron.push(tarea.nombre);
}

console.log("\n=== Resumen ===");
for (const tarea of TAREAS) console.log(`${fallaron.includes(tarea.nombre) ? "FALLÓ" : "OK   "} ${tarea.nombre}`);
if (fallaron.length) {
  console.error(`\nFallaron: ${fallaron.join(", ")}. Los demás terminaron bien.`);
  process.exit(1);
}
