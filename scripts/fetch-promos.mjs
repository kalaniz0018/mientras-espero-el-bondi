import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const args = process.argv.slice(2);
const OUT = args.find((a) => !a.startsWith("--")) ?? "public/promos.json";
const ESTRICTO = args.includes("--estricto");
const PREVIO = args.find((a) => a.startsWith("--previo="))?.slice(9);
const HORAS_VIGENCIA_PREVIO = 6;
const TIMEOUT_MS = 20_000;
const UA = "mientras-espero-el-bondi/1.0 (lector de promociones; +https://github.com/kalaniz0018/mientras-espero-el-bondi)";

const MODO_FEED = "https://www.modo.com.ar/promos/ai-feed.jsonld";
const MODO_COMERCIOS = { jumbo: "Jumbo", "changomás": "ChangoMás", changomas: "ChangoMás", coto: "Coto", dia: "Día", "día": "Día", disco: "Disco" };

const CARREFOUR = "https://www.carrefour.com.ar";
const CARREFOUR_PAGINAS = 6;

const zona = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit",
});
const fechaAR = (d) => zona.format(d);
const hoy = fechaAR(new Date());
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function pedir(url, tipo = "json") {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: tipo === "json" ? "application/json, application/ld+json" : "text/html", "Accept-Language": "es-AR,es;q=0.9" },
    redirect: "follow",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return tipo === "json" ? res.json() : res.text();
}

const sinTildes = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const mayuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const limpiarNombre = (s = "") =>
  s.replace(/\s+\d+([.,]\d+)?\s*(grs?|gr|g|kg|ml|cc|lts?|l|uni(dades)?|u)\b.*$/i, "").replace(/\s+/g, " ").trim().slice(0, 48);
const titulo = (s) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s(])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()) : s);

async function leerModo() {
  const feed = await pedir(MODO_FEED);
  const lista = (feed["@graph"] ?? []).find((g) => g["@type"] === "ItemList");
  if (!lista?.itemListElement?.length) throw new Error("feed sin promociones");
  const mejores = new Map();
  for (const { item } of lista.itemListElement) {
    const lugar = item?.availableAtOrFrom?.name?.trim() ?? "";
    const comercio = MODO_COMERCIOS[lugar.toLowerCase()];
    const porcentaje = Number(/(\d{1,2})\s*%\s*de reintegro/i.exec(item?.description ?? "")?.[1]);
    if (!comercio || !porcentaje || !item.url?.startsWith("https://www.modo.com.ar/")) continue;
    const promo = {
      id: "modo-" + sinTildes(comercio).toLowerCase(),
      comercio,
      categoria: "Súper",
      porcentaje,
      tipo: "reintegro",
      detalle: "Reintegro pagando con MODO",
      parcial: true,
      fuente: "MODO",
      url: item.url,
      desde: fechaAR(new Date(item.validFrom)),
      hasta: fechaAR(new Date(item.validThrough)),
    };
    if (promo.desde > hoy || promo.hasta < hoy) continue;
    const actual = mejores.get(comercio);
    if (!actual || actual.porcentaje < porcentaje) mejores.set(comercio, promo);
  }
  if (!mejores.size) throw new Error("ninguna promo de los comercios elegidos");
  return { descuentos: [...mejores.values()], ofertas: [] };
}

function fechaCorta(texto, anioBase) {
  const m = /(\d{1,2})[./](\d{1,2})/.exec(texto);
  if (!m) return null;
  const [anio, mesHoy] = anioBase.split("-").map(Number);
  const dia = Number(m[1]);
  const mes = Number(m[2]);
  if (dia < 1 || dia > 31 || mes < 1 || mes > 12) return null;
  const y = mes < mesHoy - 6 ? anio + 1 : mes > mesHoy + 6 ? anio - 1 : anio;
  return `${y}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;
}

const nombreTeaser = (t) => t?.["<Name>k__BackingField"] ?? t?.Name ?? "";
const efectosTeaser = (t) => t?.["<Effects>k__BackingField"]?.["<Parameters>k__BackingField"] ?? t?.Effects?.Parameters ?? [];
const valor = (p) => p?.["<Value>k__BackingField"] ?? p?.Value;
const nombre = (p) => p?.["<Name>k__BackingField"] ?? p?.Name;

function leerTeaserVtex(texto, producto, base = hoy) {
  if (!/^PROMO-/i.test(texto)) return null;
  const [izq, der = ""] = texto.replace(/^PROMO-/i, "").split(/-Reg-/i);
  const tipo = /(\d)\s*x\s*(\d)/i.exec(izq);
  const segundo = /2do al (\d{2,3})\s*%/i.exec(izq);
  if (!tipo && !segundo) return null;
  const oferta = tipo ? `${tipo[1]}x${tipo[2]}` : `2do al ${segundo[1]}%`;
  const extras = [];
  if (/exclusivo online/i.test(izq)) extras.push("Solo online");
  if (/mi crf/i.test(izq)) extras.push("Con Mi Carrefour");
  let nombreProducto = izq
    .replace(tipo?.[0] ?? segundo[0], " ")
    .replace(/exclusivo online|mi crf|max \d+ unidades|combinable|iguales/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (/^crf$/i.test(nombreProducto)) nombreProducto = "Productos Carrefour";
  if (/iguales/i.test(izq) || !nombreProducto) nombreProducto = limpiarNombre(producto?.productName) || producto?.brand || "";
  if (!nombreProducto) return null;
  const partes = der.split(/\s+al\s+/i);
  const hasta = partes.length > 1 ? fechaCorta(partes.at(-1), base) : null;
  return { oferta, producto: mayuscula(titulo(nombreProducto)), extras, hasta };
}

async function leerCarrefour() {
  const productos = [];
  for (let i = 0; i < CARREFOUR_PAGINAS; i++) {
    const desde = i * 50;
    const pagina = await pedir(`${CARREFOUR}/api/catalog_system/pub/products/search?_from=${desde}&_to=${desde + 49}&O=OrderByTopSaleDESC`);
    if (!Array.isArray(pagina)) throw new Error("respuesta inesperada");
    productos.push(...pagina);
    await pausa(800);
  }
  if (!productos.length) throw new Error("sin productos");

  const bancos = new Map();
  const ofertas = new Map();
  for (const p of productos) {
    const oferta = p?.items?.[0]?.sellers?.[0]?.commertialOffer;
    for (const t of oferta?.Teasers ?? []) {
      const texto = nombreTeaser(t).trim();
      const pct = Number(valor(efectosTeaser(t).find((e) => nombre(e) === "PercentualDiscount")));
      if (!/^PROMO-/i.test(texto) && pct > 0 && pct <= 100) {
        if (!bancos.has(texto)) bancos.set(texto, pct);
        continue;
      }
      const leida = leerTeaserVtex(texto, p);
      if (!leida || (leida.hasta && leida.hasta < hoy)) continue;
      const clave = leida.oferta + "|" + leida.producto;
      if (!ofertas.has(clave)) ofertas.set(clave, leida);
    }
  }

  const descuentos = [...bancos].map(([texto, porcentaje]) => {
    const medio = texto.replace(/\d{1,3}\s*%\s*(off)?/i, "").replace(/\s+/g, " ").trim();
    return {
      id: "carrefour-" + sinTildes(medio).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      comercio: "Carrefour",
      categoria: "Súper",
      porcentaje,
      tipo: "descuento",
      detalle: [medio, "En carrefour.com.ar"].filter(Boolean).join(" · "),
      parcial: false,
      fuente: "Carrefour",
      url: CARREFOUR + "/",
      desde: null,
      hasta: null,
    };
  });

  const orden = (o) => (o === "2x1" ? 0 : /x/.test(o) ? 1 : 2);
  const items = [...ofertas.values()].sort((a, b) =>
    orden(a.oferta) - orden(b.oferta) || b.oferta.localeCompare(a.oferta) || a.producto.localeCompare(b.producto, "es"));
  return {
    descuentos,
    ofertas: items.length ? [{ id: "carrefour", comercio: "Carrefour", categoria: "Súper", fuente: "Carrefour", url: CARREFOUR + "/", items }] : [],
  };
}

const FUENTES = [
  { id: "modo", nombre: "MODO", leer: leerModo },
  { id: "carrefour", nombre: "Carrefour", leer: leerCarrefour },
];

async function previoFresco() {
  if (!PREVIO) return null;
  try {
    const previo = await pedir(PREVIO);
    const horas = (Date.now() - Date.parse(previo.generado)) / 3_600_000;
    const ids = FUENTES.map((f) => f.id).join();
    if (previo.version === 1 && horas < HORAS_VIGENCIA_PREVIO && previo.fuentes?.map((f) => f.id).join() === ids && previo.fuentes.every((f) => f.ok)) return previo;
  } catch {
    return null;
  }
  return null;
}

async function main() {
  const previo = await previoFresco();
  if (previo) {
    await mkdir(dirname(OUT), { recursive: true });
    await writeFile(OUT, JSON.stringify(previo));
    console.log(`Promos: uso el archivo publicado (${previo.generado}), todavía está fresco.`);
    return;
  }

  const salida = { version: 1, generado: new Date().toISOString(), fuentes: [], descuentos: [], ofertas: [] };
  for (const fuente of FUENTES) {
    try {
      const { descuentos, ofertas } = await fuente.leer();
      salida.descuentos.push(...descuentos);
      salida.ofertas.push(...ofertas);
      salida.fuentes.push({ id: fuente.id, nombre: fuente.nombre, ok: true });
      console.log(`OK    ${fuente.nombre}: ${descuentos.length} descuentos, ${ofertas.reduce((n, o) => n + o.items.length, 0)} ofertas`);
    } catch (err) {
      salida.fuentes.push({ id: fuente.id, nombre: fuente.nombre, ok: false, error: String(err?.message ?? err) });
      console.log(`FALLA ${fuente.nombre}: ${err?.message ?? err}`);
    }
  }
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(salida));
  console.log(`Escribí ${OUT}`);
  const fallas = salida.fuentes.filter((f) => !f.ok);
  if (ESTRICTO && fallas.length) {
    console.error(`No respondieron: ${fallas.map((f) => f.nombre).join(", ")}`);
    process.exit(1);
  }
}

main();
