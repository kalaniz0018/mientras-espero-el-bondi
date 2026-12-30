// Temporal: muestra cómo viene la serie del IDECBA.
import XLSX from "xlsx";
import { leer } from "./archivos-indec.mjs";
const B = "https://www.estadisticaciudad.gob.ar/eyc";
const enlaces = async (u) => {
  const h = String(await leer(u));
  console.log(`\n==== ${u} ${h.length}`);
  return [...new Set([...h.matchAll(/href=["']([^"']+)["']/g)].map((m) => m[1]))];
};
const archivos = new Set();
try { console.log(String(await leer("https://www.estadisticaciudad.gob.ar/robots.txt")).slice(0, 600)); } catch (e) { console.log("robots", e.message); }
for (const c of ["valor-de-las-canastas", "linea-de-pobreza-e-indigencia"]) {
  try {
    const paginas = (await enlaces(`${B}/categoria-banco-datos/${c}/`)).filter((l) => /\/banco-datos\//.test(l));
    console.log(paginas.join("\n"));
    for (const p of paginas.slice(0, 1)) for (const l of await enlaces(p)) if (/\.(xlsx?|csv|ods)/i.test(l)) { console.log("ARCHIVO", l); archivos.add(l); }
  } catch (e) { console.log(c, "ERROR", e.message, e.cause?.code); }
}
for (const a of archivos) {
  try {
    const w = XLSX.read(await leer(a), { type: "buffer" });
    console.log(`\n#### ${a}\nhojas: ${w.SheetNames.join(" | ")}`);
    for (const n of w.SheetNames.slice(0, 4)) {
      const f = XLSX.utils.sheet_to_json(w.Sheets[n], { header: 1, defval: "" });
      console.log(`-- "${n}" filas ${f.length}`);
      f.forEach((x, i) => { if ((i < 9 || i > f.length - 24) && x.some((c) => c !== "")) console.log(`  ${i}: ${x.slice(0, 14).map((c) => String(c).replace(/\s+/g, " ").slice(0, 45)).join(" ; ")}`); });
    }
  } catch (e) { console.log(a, "ERROR", e.message); }
}
