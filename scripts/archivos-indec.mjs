// Lo que comparten los scripts que leen archivos del INDEC.
import { readFile } from "node:fs/promises";

const TIMEOUT_MS = 60_000;
const UA = "mientras-espero-el-bondi/1.0 (+https://github.com/kalaniz0018/mientras-espero-el-bondi)";

export const ESPERA_MS = 60 * 60_000; // salen una vez por mes o menos: alcanza con mirar cada hora
export const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export const redondear = (n) => Math.round(n * 10) / 10;

/** Valor de --nombre=... en la línea de comandos. */
export const opcion = (nombre) =>
  process.argv.find((a) => a.startsWith(`--${nombre}=`))?.slice(nombre.length + 3);

export async function leer(origen) {
  if (!origen.startsWith("http")) return readFile(origen);
  const res = await fetch(origen, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${origen}`);
  return Buffer.from(await res.arrayBuffer());
}
