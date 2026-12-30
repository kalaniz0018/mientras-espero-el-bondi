// Temporal: muestra cómo vienen los archivos públicos del INDEC.
import XLSX from "xlsx";
const S = "https://www.indec.gob.ar/ftp/cuadros/sociedad", E = "https://www.indec.gob.ar/ftp/cuadros/economia";
const corto = (f) => f.slice(0, 18).map((c) => String(c).replace(/\s+/g, " ").slice(0, 30)).join(" ; ");
for (const u of [`${S}/serie_cba_cbt.xls`, `${S}/indice_salarios.csv`, `${S}/variacion_indice_salarios.csv`, `${E}/sh_emae_mensual_base2004.xls`, `${E}/sh_emae_actividad_base2004.xls`, `${E}/serie_supermercados.xlsx`, `${S}/cuadros_tasas_indicadores_eph_12_26.xls`, `${S}/cuadros_informe_pobreza_09_26.xls`]) {
  try {
    const r = await fetch(u, { headers: { "User-Agent": "mientras-espero-el-bondi/1.0" }, signal: AbortSignal.timeout(40000) });
    const buf = Buffer.from(await r.arrayBuffer());
    console.log(`\n==== ${u} ${r.status} ${buf.length}`);
    if (!r.ok) continue;
    if (u.endsWith(".csv")) {
      const l = new TextDecoder("latin1").decode(buf).trim().split(/\r?\n/);
      console.log([...l.slice(0, 4), "...", ...l.slice(-8)].join("\n"));
      continue;
    }
    const w = XLSX.read(buf, { type: "buffer" });
    console.log("hojas:", w.SheetNames.join(" | "));
    for (const n of w.SheetNames.slice(0, 26)) {
      const f = XLSX.utils.sheet_to_json(w.Sheets[n], { header: 1, defval: "" });
      const largo = f.length > 48;
      console.log(`-- "${n}" filas ${f.length}`);
      f.forEach((x, i) => { if ((!largo || i < 9 || i > f.length - 18) && x.some((c) => c !== "")) console.log(`  ${i}: ${corto(x)}`); });
    }
  } catch (e) { console.log(u, "ERROR", e.message, e.cause?.code); }
}
