// Canasta, sueldos, trabajo, pobreza, economía y supermercados (INDEC), y clases sociales
// (IDECBA, Ciudad de Buenos Aires): lee sus archivos y deja un informes.json chico para la app.
//
//   node scripts/informes.mjs [salida.json] [--previo=URL]
//
// Cada tema va por su cuenta: si uno falla o cambió de forma, queda su último dato bueno.
import { readFile } from "node:fs/promises";
import XLSX from "xlsx";
import { ESPERA_MS, MESES, leer, opcion, redondear } from "./archivos-indec.mjs";
import { consultadoHace, guardar } from "./previo.mjs";

const SALIDA = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "public/informes.json";
const PREVIO = opcion("previo");
const SOCIEDAD = "https://www.indec.gob.ar/ftp/cuadros/sociedad";
const ECONOMIA = "https://www.indec.gob.ar/ftp/cuadros/economia";
const IDECBA = "https://www.estadisticaciudad.gob.ar/eyc";

const REGIONES = ["Gran Buenos Aires", "Cuyo", "Noreste", "Noroeste", "Pampeana", "Patagonia"];
const EDADES_POBREZA = { "0-14": "Hasta 14 años", "15-29": "De 15 a 29 años", "30-64": "De 30 a 64 años", "65 y más": "65 años o más" };
const EDADES_TRABAJO = ["Mujeres de 14 a 29 años", "Varones de 14 a 29 años", "Mujeres de 30 a 64 años", "Varones de 30 a 64 años"];
const SECTORES = {
  A: "Campo",
  B: "Pesca",
  C: "Minas y petróleo",
  D: "Industria",
  E: "Luz, gas y agua",
  F: "Construcción",
  G: "Comercio",
  H: "Hoteles y restaurantes",
  I: "Transporte",
  J: "Bancos",
  K: "Alquileres y empresas",
  L: "Administración pública",
  M: "Educación",
  N: "Salud",
  O: "Otros servicios",
};
const CUANTOS_SECTORES = 3; // de cada lado

const texto = (celda) => String(celda ?? "").replace(/\s+/g, " ").trim();
const exigir = (condicion, mensaje) => {
  if (!condicion) throw new Error(mensaje);
};
const deMayorAMenor = (a, b) => b.valor - a.valor;
const dosCifras = (n) => String(n).padStart(2, "0");

function numero(celda) {
  if (typeof celda === "number") return celda;
  const s = texto(celda);
  return /^-?\d+(,\d+)?$/.test(s) ? Number(s.replace(",", ".")) : null;
}

/** Un porcentaje posible. Si no lo es, el archivo cambió y es mejor no publicarlo. */
function porcentaje(celda, minimo = 0, maximo = 100) {
  const n = numero(celda);
  exigir(n !== null && n >= minimo && n <= maximo, `valor inesperado: "${texto(celda)}"`);
  return redondear(n);
}

function abrir(contenido) {
  const libro = XLSX.read(contenido, { type: "buffer" });
  return (nombre) => {
    const hoja = libro.SheetNames.find((h) => texto(h) === nombre);
    exigir(hoja, `no está la hoja ${nombre}`);
    return XLSX.utils.sheet_to_json(libro.Sheets[hoja], { header: 1, defval: "" });
  };
}

/** La fila que empieza con ese nombre, sin contar notas como "(1)". */
function fila(filas, nombre, desde = 0) {
  const encontrada = filas.slice(desde).find((f) => texto(f[0]).replace(/( \(\d\))+$/, "") === nombre);
  exigir(encontrada, `no está la fila ${nombre}`);
  return encontrada;
}

const porNombre = (filas, nombres, columna, desde) =>
  nombres.map((nombre) => ({ nombre, valor: porcentaje(fila(filas, nombre, desde)[columna]) })).sort(deMayorAMenor);

const mesDeFecha = (celda) => {
  if (typeof celda !== "number") return null;
  const f = XLSX.SSF.parse_date_code(celda);
  return `${f.y}-${dosCifras(f.m)}`;
};

const siguiente = (periodo) => {
  const [anio, resto] = periodo.split("-");
  const letra = resto.match(/^[TS]/)?.[0] ?? "";
  const n = Number(resto.slice(letra.length)) + 1;
  const ultimo = { "": 12, T: 4, S: 2 }[letra];
  const [a, m] = n > ultimo ? [Number(anio) + 1, 1] : [anio, n];
  return `${a}-${letra}${letra ? m : dosCifras(m)}`;
};

/** Los últimos `cuantos` períodos, sin huecos: [["2026-10", 1.6], …] */
function ultimos(serie, cuantos) {
  const cola = serie.slice(-cuantos);
  exigir(cola.length === cuantos, "faltan períodos");
  cola.slice(1).forEach(([p], i) => exigir(p === siguiente(cola[i][0]), `después de ${cola[i][0]} viene ${p}`));
  return cola;
}

const igualPeriodo = (...series) => {
  const periodo = series[0].at(-1)[0];
  exigir(series.every((s) => s.at(-1)[0] === periodo), "las series no terminan en el mismo período");
  return periodo;
};

// --- Canasta -------------------------------------------------------------

export function leerCanasta(contenido) {
  const hogares = abrir(contenido)("Hogares");
  const mensual = (columna) =>
    ultimos(
      hogares
        .filter((f) => mesDeFecha(f[0]) && numero(f[columna]) > 0)
        .map((f) => [mesDeFecha(f[0]), Math.round(f[columna])]),
      12,
    );
  exigir([1, 2, 3, 5, 6, 7].every((c) => texto(hogares[4][c]) === `Hogar ${((c - 1) % 4) + 1}`), "cambiaron los hogares");
  const total = mensual(6);
  const comida = mensual(2);
  const de3 = mensual(5);
  const de5 = mensual(7);
  exigir(comida.every(([, v], i) => v < total[i][1]), "la comida no puede costar más que el total");
  return { periodo: igualPeriodo(total, comida, de3, de5), total, comida, de3, de5: de5.at(-1)[1] };
}

// --- Sueldos -------------------------------------------------------------

export function leerSueldos(contenido) {
  const [titulos, ...lineas] = new TextDecoder("latin1").decode(contenido).trim().split(/\r?\n/);
  const columnas = titulos.split(";").map(texto);
  const filas = lineas.map((l) => l.split(";"));
  const serie = (columna) => {
    const c = columnas.indexOf(columna);
    exigir(c > 0, `no está la columna ${columna}`);
    return ultimos(
      filas.map((f) => {
        const [, mes, anio] = f[0].split("/");
        return [`${anio}-${dosCifras(mes)}`, f[c]];
      }),
      12,
    ).map(([mes, valor]) => [mes, porcentaje(valor, -50, 1000)]);
  };
  const datos = {
    mensual: serie("v_m_indice_total"),
    total: serie("v_i_a_indice_total"),
    privados: serie("v_i_a_sector_privado_registrado"),
    publicos: serie("v_i_a_sector_publico"),
    negro: serie("v_i_a_sector_privado_no_registrado"),
  };
  return { periodo: igualPeriodo(...Object.values(datos)), ...datos };
}

// --- Trabajo -------------------------------------------------------------

export function leerTrabajo(contenido) {
  const hoja = abrir(contenido);
  // El año está una sola vez, arriba de su primer trimestre.
  const trimestres = (filas) => {
    let anio = "";
    return filas[4].map((celda, i) => {
      anio = texto(filas[3][i]).match(/Año (\d{4})/)?.[1] ?? anio;
      const t = texto(celda).match(/^([1-4])\D* trimestre/)?.[1];
      return t && anio ? `${anio}-T${t}` : null;
    });
  };
  const serie = (filas, nombre) => {
    const f = fila(filas, nombre);
    return ultimos(trimestres(filas).flatMap((t, i) => (t ? [[t, f[i]]] : [])), 5).map(([t, v]) => [t, porcentaje(v)]);
  };
  const tasas = hoja("Cuadro 1.1");
  const desocupacion = serie(tasas, "Desocupación abierta");
  const empleo = serie(tasas, "Empleo");
  const informalidad = serie(hoja("Cuadro 2.4"), "Tasa de informalidad");

  const detalle = hoja("Cuadro 1.3");
  const columna = trimestres(detalle).lastIndexOf(desocupacion.at(-1)[0]);
  const desde = detalle.findIndex((f) => texto(f[0]) === "Desocupación");
  exigir(columna > 0 && desde > 0, "no está la desocupación por edad");

  const zonas = hoja("Cuadro 3.1");
  exigir(texto(zonas[3][3]) === "Desocupación", "cambió la desocupación por región");
  exigir(porcentaje(fila(zonas, "Total 31 aglomerados urbanos")[3]) === desocupacion.at(-1)[1], "las regiones son de otro trimestre");
  return {
    periodo: igualPeriodo(desocupacion, empleo, informalidad),
    desocupacion,
    empleo,
    informalidad,
    porEdad: porNombre(detalle, EDADES_TRABAJO, columna, desde),
    porRegion: porNombre(zonas, REGIONES, 3),
  };
}

// --- Pobreza -------------------------------------------------------------

const semestre = (celda) => {
  const s = texto(celda).match(/^([12])\D* semestre (\d{4})/);
  return s ? `${s[2]}-S${s[1]}` : null;
};

export function leerPobreza(contenido) {
  const hoja = abrir(contenido);
  const cuadro = hoja("Cuadro 1");
  const personas = (titulo) => {
    const desde = cuadro.findIndex((f) => texto(f[0]) === titulo);
    exigir(desde > 0, `no está ${titulo}`);
    const f = fila(cuadro, "Personas", desde);
    return ultimos(cuadro[2].flatMap((c, i) => (semestre(c) ? [[semestre(c), f[i]]] : [])), 5).map(([s, v]) => [s, porcentaje(v)]);
  };
  const pobreza = personas("Pobreza");
  const indigencia = personas("Indigencia");
  const periodo = igualPeriodo(pobreza, indigencia);

  const edades = hoja("Cuadro 3.2");
  exigir(semestre(edades[3][1]) === periodo && texto(edades[5][4]) === "Total de pobres", "cambió la pobreza por edad");
  const zonas = hoja("Cuadro 4.1");
  exigir(texto(zonas[3][5]) === "Personas" && texto(zonas[4][6]) === "Incidencia", "cambió la pobreza por región");
  exigir(porcentaje(fila(zonas, "Total 31 aglomerados urbanos")[6]) === pobreza.at(-1)[1], "las regiones son de otro semestre");
  return {
    periodo,
    pobreza,
    indigencia,
    porEdad: porNombre(edades, Object.keys(EDADES_POBREZA), 4).map((e) => ({ ...e, nombre: EDADES_POBREZA[e.nombre] })),
    porRegion: porNombre(zonas, REGIONES, 6),
  };
}

// --- Economía ------------------------------------------------------------

/** Filas con el año en la primera columna (una sola vez) y el mes en la segunda. */
function conMes(filas) {
  let anio = "";
  return filas.flatMap((f) => {
    anio = texto(f[0]).match(/^\d{4}/)?.[0] ?? anio;
    const mes = MESES.indexOf(texto(f[1]).toLowerCase()) + 1;
    return anio && mes ? [[`${anio}-${dosCifras(mes)}`, f]] : [];
  });
}

export function leerActividad(general, porSector) {
  const filas = abrir(general)("Tabla");
  exigir(/respecto a igual período/i.test(texto(filas[2][3])), "cambió la actividad");
  const actividad = ultimos(conMes(filas), 12).map(([mes, f]) => [mes, porcentaje(f[3], -60, 60)]);
  const periodo = actividad.at(-1)[0];

  const hoja = abrir(porSector)("Tabla Var Letras");
  const [mes, ultima] = conMes(hoja).at(-1);
  exigir(mes === periodo, "los sectores son de otro mes");
  const sectores = hoja[2]
    .flatMap((titulo, i) => {
      const nombre = SECTORES[texto(titulo).match(/^([A-O]) ?-/)?.[1]];
      return nombre ? [{ nombre, valor: porcentaje(ultima[i], -100, 1000) }] : [];
    })
    .sort(deMayorAMenor);
  exigir(sectores.length === Object.keys(SECTORES).length, "faltan sectores");
  return {
    periodo,
    actividad,
    suben: sectores.filter((s) => s.valor > 0).slice(0, CUANTOS_SECTORES),
    bajan: sectores.filter((s) => s.valor < 0).slice(-CUANTOS_SECTORES).reverse(),
  };
}

export function leerSupermercados(contenido) {
  const filas = abrir(contenido)("Cuadro 1");
  exigir(/mismo mes del año/i.test(texto(filas[4][2])), "cambió el cuadro de supermercados");
  const ventas = ultimos(filas.filter((f) => mesDeFecha(f[0])).map((f) => [mesDeFecha(f[0]), f[2]]), 12)
    .map(([mes, v]) => [mes, porcentaje(v, -60, 60)]);
  return { periodo: ventas.at(-1)[0], ventas };
}

// --- Clases sociales, según el IDECBA ------------------------------------

// Cuántas canastas totales hacen falta. Lo define el IDECBA en sus informes mensuales.
const CLASE_MEDIA = 1.25;
const CLASE_ALTA = 4;

/** Familia de 4 con casa propia (Hogar 1). Un mes por columna. */
export function leerClases(contenido) {
  const filas = abrir(contenido)("Canasta_cons_hogar1");
  const canasta = fila(filas, "Canasta total");
  const alimentos = filas.find((f) => texto(f[0]).startsWith("Canasta Alimentaria y de Servicios"));
  exigir(alimentos, "cambió la canasta de la Ciudad");
  const meses = ultimos(
    filas[2].flatMap((celda, i) => (mesDeFecha(celda) && numero(canasta[i]) > numero(alimentos[i]) ? [[mesDeFecha(celda), numero(canasta[i])]] : [])),
    12,
  );
  const desde = (canastas) => meses.map(([mes, valor]) => [mes, Math.round(valor * canastas)]);
  return { periodo: meses.at(-1)[0], media: desde(CLASE_MEDIA), alta: desde(CLASE_ALTA) };
}

/** El archivo cambia de carpeta cada tanto: se busca en la página de la serie. */
async function archivoDeClases() {
  const enlace = async (pagina, patron, que) => {
    const url = String(await leer(pagina)).match(patron)?.[1];
    exigir(url, `no encuentro ${que} en la página del IDECBA`);
    return url;
  };
  const serie = await enlace(
    `${IDECBA}/categoria-banco-datos/valor-de-las-canastas/`,
    /href="(https:\/\/www\.estadisticaciudad\.gob\.ar\/eyc\/banco-datos\/[^"]*hogar-1\/)"/,
    "la serie",
  );
  return leer(await enlace(serie, /href="(https:\/\/www\.estadisticaciudad\.gob\.ar\/[^"]*hogar1[^"]*\.xlsx)"/i, "el archivo"));
}

// --- De dónde sale cada uno ----------------------------------------------

/** Algunos archivos llevan en el nombre el mes en que salieron: se busca el más nuevo. */
async function masNuevo(nombre, meses) {
  const hoy = new Date();
  for (let i = 0; i < meses; i++) {
    const f = new Date(Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth() - i, 1));
    const url = `${SOCIEDAD}/${nombre}_${dosCifras(f.getUTCMonth() + 1)}_${String(f.getUTCFullYear()).slice(2)}.xls`;
    try {
      const contenido = await leer(url);
      // Cuando el archivo no existe, puede venir una página web en su lugar.
      if (contenido.readUInt16BE(0) === 0xd0cf || contenido.readUInt16BE(0) === 0x504b) return contenido;
    } catch (err) {
      if (!/HTTP 404/.test(err.message)) throw err;
    }
  }
  throw new Error(`no encuentro ${nombre}`);
}

const TEMAS = {
  canasta: async () => leerCanasta(await leer(`${SOCIEDAD}/serie_cba_cbt.xls`)),
  sueldos: async () => leerSueldos(await leer(`${SOCIEDAD}/variacion_indice_salarios.csv`)),
  trabajo: async () => leerTrabajo(await masNuevo("cuadros_tasas_indicadores_eph", 5)),
  pobreza: async () => leerPobreza(await masNuevo("cuadros_informe_pobreza", 8)),
  actividad: async () =>
    leerActividad(
      await leer(`${ECONOMIA}/sh_emae_mensual_base2004.xls`),
      await leer(`${ECONOMIA}/sh_emae_actividad_base2004.xls`),
    ),
  clases: async () => leerClases(await archivoDeClases()),
  supermercados: async () => leerSupermercados(await leer(`${ECONOMIA}/serie_supermercados.xlsx`)),
};

const valido = (d) => d?.version === 1 && Object.keys(TEMAS).every((t) => d[t]?.periodo);

async function traer(origen) {
  try {
    const datos = JSON.parse(String(await leer(origen)));
    return valido(datos) ? datos : null;
  } catch {
    return null;
  }
}

/** Lo publicado y lo que viene con la app: de cada tema, lo más nuevo. */
async function traerAnterior() {
  const deLaApp = await traer(SALIDA);
  const publicado = PREVIO ? await traer(PREVIO) : null;
  if (!publicado || !deLaApp) return { publicado, anterior: publicado ?? deLaApp ?? {} };
  const anterior = { ...publicado };
  for (const t of Object.keys(TEMAS)) if (deLaApp[t].periodo > publicado[t].periodo) anterior[t] = deLaApp[t];
  return { publicado, anterior };
}

const { publicado, anterior } = await traerAnterior();
if (publicado && consultadoHace(publicado) < ESPERA_MS) {
  await guardar(SALIDA, anterior);
  console.log("Informes: uso lo publicado, todavía no toca consultar.");
} else {
  const nuevo = { ...anterior, version: 1, intentado: new Date().toISOString() };
  for (const [tema, buscar] of Object.entries(TEMAS)) {
    try {
      const datos = await buscar();
      exigir(!(anterior[tema]?.periodo > datos.periodo), `el INDEC devolvió un período anterior (${datos.periodo})`);
      nuevo[tema] = datos;
      console.log(`Informes: ${tema} · ${datos.periodo}`);
    } catch (err) {
      console.error(`Informes: ${tema} queda en ${anterior[tema]?.periodo ?? "nada"}: ${err.message} ${err.cause?.code ?? ""}`);
      process.exitCode = 1;
    }
  }
  if (valido(nuevo)) await guardar(SALIDA, nuevo);
}
