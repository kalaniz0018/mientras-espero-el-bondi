// Inflación: lee los archivos del INDEC y deja un inflacion.json chico para la app.
//
//   node scripts/inflacion.mjs [salida.json] [--previo=URL] [--csv=archivo] [--xls=archivo]
//
// --csv y --xls sirven para armarlo con archivos bajados a mano, si el INDEC no responde.
// Si algo falla, queda el último dato bueno.
import { readFile } from "node:fs/promises";
import XLSX from "xlsx";
import { consultadoHace, guardar } from "./previo.mjs";

const opcion = (nombre) =>
  process.argv.find((a) => a.startsWith(`--${nombre}=`))?.slice(nombre.length + 3);
const SALIDA = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "public/inflacion.json";
const PREVIO = opcion("previo");
const BASE = "https://www.indec.gob.ar/ftp/cuadros/economia";
const CSV = opcion("csv") ?? `${BASE}/serie_ipc_divisiones.csv`;
const XLS = opcion("xls") ?? `${BASE}/sh_ipc_precios_promedio.xls`;

const ESPERA_MS = 60 * 60_000; // el dato sale una vez por mes: alcanza con mirar cada hora
const TIMEOUT_MS = 60_000;
const UA = "mientras-espero-el-bondi/1.0 (+https://github.com/kalaniz0018/mientras-espero-el-bondi)";
const REGIONES = { GBA: "Gran Buenos Aires", Pampeana: "Pampeana", Noreste: "Noreste", Noroeste: "Noroeste", Cuyo: "Cuyo", Patagonia: "Patagonia" };
const RUBROS = 12;
const PRODUCTOS = 3; // cuántos se muestran de cada lado
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const redondear = (n) => Math.round(n * 10) / 10;
const cambio = (ahora, antes) => redondear((ahora / antes - 1) * 100);
const numero = (s) => (/^-?\d+(,\d+)?$/.test(s) ? Number(s.replace(",", ".")) : null);

async function leer(origen) {
  if (!origen.startsWith("http")) return readFile(origen);
  const res = await fetch(origen, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${origen}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Índices, rubros y regiones. Falla si el archivo cambió de forma. */
export function leerIndices(contenido) {
  const [titulos, ...lineas] = new TextDecoder("latin1").decode(contenido).trim().split(/\r?\n/);
  const columnas = titulos.split(";");
  const filas = lineas.map((l) => {
    const v = l.split(";");
    return Object.fromEntries(columnas.map((c, i) => [c, v[i]]));
  });
  const general = filas
    .filter((f) => f.Codigo === "0" && f.Region === "Nacional")
    .sort((a, b) => a.Periodo.localeCompare(b.Periodo))
    .map((f) => ({
      mes: `${f.Periodo.slice(0, 4)}-${f.Periodo.slice(4)}`,
      indice: numero(f.Indice_IPC),
      mensual: numero(f.v_m_IPC),
      interanual: numero(f.v_i_a_IPC),
    }));
  const ultimo = general.at(-1);
  if (general.length < 24 || general.some((g) => !g.indice) || ultimo.mensual === null || ultimo.interanual === null)
    throw new Error("el archivo de índices no tiene el formato esperado");

  const periodo = ultimo.mes.replace("-", "");
  const delMes = filas.filter((f) => f.Periodo === periodo);
  const rubros = delMes
    .filter((f) => f.Region === "Nacional" && /^\d\d$/.test(f.Codigo))
    .map((f) => ({ codigo: f.Codigo, nombre: f.Descripcion, valor: numero(f.v_m_IPC) }));
  const regiones = delMes
    .filter((f) => f.Codigo === "0" && REGIONES[f.Region])
    .map((f) => ({ nombre: REGIONES[f.Region], valor: numero(f.v_m_IPC) }));
  const completo = [...rubros, ...regiones].every((x) => x.valor !== null);
  if (rubros.length !== RUBROS || regiones.length !== Object.keys(REGIONES).length || !completo)
    throw new Error("faltan rubros o regiones");

  const diciembre = general.find((g) => g.mes === `${Number(ultimo.mes.slice(0, 4)) - 1}-12`);
  const deMayorAMenor = (a, b) => b.valor - a.valor;
  return {
    periodo: ultimo.mes,
    meses: general.slice(-6).map((g) => ({ fecha: g.mes, valor: g.mensual })),
    interanual: ultimo.interanual,
    acumulado: cambio(ultimo.indice, diciembre.indice),
    rubros: rubros.sort(deMayorAMenor),
    regiones: regiones.sort(deMayorAMenor),
    indices: general.map((g) => [g.mes, g.indice]),
  };
}

/** Los productos que más subieron y bajaron en el mes, en Gran Buenos Aires. */
export function leerProductos(contenido, periodo) {
  const hoja = XLSX.read(contenido, { type: "buffer" }).Sheets.GBA;
  if (!hoja) throw new Error("no está la hoja GBA");
  const filas = XLSX.utils.sheet_to_json(hoja, { header: 1, defval: "" });
  const meses = filas.findIndex((f) => f.filter((c) => MESES.includes(String(c).trim().toLowerCase())).length > 12);
  if (meses < 1) throw new Error("no encuentro los meses");
  // El año está una sola vez, arriba de su primer mes.
  let anio = "";
  let columna = -1;
  filas[meses].forEach((celda, i) => {
    anio = String(filas[meses - 1][i] ?? "").match(/\d{4}/)?.[0] ?? anio;
    const mes = MESES.indexOf(String(celda).trim().toLowerCase()) + 1;
    if (mes && `${anio}-${String(mes).padStart(2, "0")}` === periodo) columna = i;
  });
  if (columna < 1) throw new Error(`no están los precios de ${periodo}`);
  const cambios = filas
    .slice(meses + 1)
    .filter((f) => f[1] && f[columna] > 0 && f[columna - 1] > 0)
    .map((f) => ({ nombre: String(f[0]).trim(), valor: cambio(f[columna], f[columna - 1]) }))
    .sort((a, b) => b.valor - a.valor);
  if (cambios.length < 20) throw new Error("faltan productos");
  return {
    suben: cambios.filter((c) => c.valor > 0).slice(0, PRODUCTOS),
    bajan: cambios.filter((c) => c.valor < 0).slice(-PRODUCTOS).reverse(),
  };
}

async function traerPrevio() {
  if (!PREVIO) return null;
  try {
    const res = await fetch(PREVIO, { signal: AbortSignal.timeout(20_000) });
    const datos = res.ok ? await res.json() : null;
    return datos?.version === 1 && datos.periodo ? datos : null;
  } catch {
    return null;
  }
}

const previo = await traerPrevio();
if (previo && consultadoHace(previo) < ESPERA_MS) {
  await guardar(SALIDA, previo);
  console.log(`Inflación: uso lo publicado (${previo.periodo}), todavía no toca consultar.`);
} else {
  const ahora = new Date().toISOString();
  try {
    const datos = leerIndices(await leer(CSV));
    if (previo && datos.periodo < previo.periodo) throw new Error(`el INDEC devolvió un mes anterior (${datos.periodo})`);
    let productos = previo?.periodo === datos.periodo ? previo.productos : undefined;
    try {
      productos = leerProductos(await leer(XLS), datos.periodo);
    } catch (err) {
      console.error(`Inflación: sin productos nuevos: ${err.message}`);
    }
    await guardar(SALIDA, { version: 1, generado: ahora, intentado: ahora, ...datos, productos });
    console.log(`Inflación: ${datos.periodo} · ${datos.meses.at(-1).valor}% · ${datos.rubros.length} rubros · productos: ${productos ? "sí" : "no"}`);
  } catch (err) {
    console.error(`Inflación: ${err.message}. ${err.cause?.code ?? ""}`);
    if (previo) await guardar(SALIDA, { ...previo, intentado: ahora });
    process.exitCode = 1;
  }
}
