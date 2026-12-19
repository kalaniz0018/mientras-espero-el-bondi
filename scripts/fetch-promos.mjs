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
const limpiarNombre = (s = "") => {
  const base = s
    .replace(/\s+x\s*\d.*$/i, "")
    .replace(/\s+\d+([.,]\d+)?\s*(grs?|gr|g|kg|ml|cc|lts?|l|uni(dades)?|u|comp)\b.*$/i, "")
    .replace(/\s+x$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (base.length <= 44) return base;
  return base.slice(0, 44).replace(/\s+\S*$/, "").replace(/(\s+(en|de|del|y|con|a|para|sabor|x))+$/i, "");
};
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

async function productosVtex(host, paginas) {
  const productos = [];
  for (let i = 0; i < paginas; i++) {
    const desde = i * 50;
    const pagina = await pedir(`${host}/api/catalog_system/pub/products/search?_from=${desde}&_to=${desde + 49}&O=OrderByTopSaleDESC`);
    if (!Array.isArray(pagina)) throw new Error("respuesta inesperada");
    productos.push(...pagina);
    await pausa(800);
  }
  if (!productos.length) throw new Error("sin productos");
  return productos;
}

const teasersDe = (p) => p?.items?.[0]?.sellers?.[0]?.commertialOffer?.Teasers ?? [];
const ordenOferta = (o) => (o === "2x1" ? 0 : /x/.test(o) ? 1 : 2);
const ordenarItems = (items) => items.sort((a, b) =>
  ordenOferta(a.oferta) - ordenOferta(b.oferta) || b.oferta.localeCompare(a.oferta) || a.producto.localeCompare(b.producto, "es"));
const grupo = (id, comercio, categoria, url, items) =>
  items.length ? [{ id, comercio, categoria, fuente: comercio, url, items: ordenarItems(items) }] : [];

async function leerCarrefour() {
  const productos = await productosVtex(CARREFOUR, CARREFOUR_PAGINAS);
  const bancos = new Map();
  const ofertas = new Map();
  for (const p of productos) {
    for (const t of teasersDe(p)) {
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
  return { descuentos, ofertas: grupo("carrefour", "Carrefour", "Súper", CARREFOUR + "/", [...ofertas.values()]) };
}

function leerOfertasProducto(productos, extrasPorTexto, comercio) {
  const grupos = new Map();
  for (const p of productos) {
    for (const t of teasersDe(p)) {
      const texto = nombreTeaser(t).split("#")[0].trim();
      const tipo = /^(\d)\s*x\s*(\d)\b/i.exec(texto);
      const segundo = /^2do al (\d{2,3})\s*%/i.exec(texto);
      if (!tipo && !segundo) continue;
      const oferta = tipo ? `${tipo[1]}x${tipo[2]}` : `2do al ${segundo[1]}%`;
      const extras = extrasPorTexto.filter(([re]) => re.test(texto)).map(([, e]) => e);
      const marca = String(p.brand ?? "").trim();
      const clave = oferta + "|" + extras.join() + "|" + (marca || p.productName);
      const nombreLimpio = limpiarNombre(p.productName);
      if (!nombreLimpio) continue;
      const actual = grupos.get(clave);
      if (actual) actual.nombres.add(nombreLimpio);
      else grupos.set(clave, { oferta, extras, marca, nombres: new Set([nombreLimpio]) });
    }
  }
  return [...grupos.values()].map(({ oferta, extras, marca, nombres }) => {
    const [primero] = nombres;
    const producto = nombres.size === 1 || !marca || /[/]/.test(marca)
      ? primero + (nombres.size > 1 ? " y otros" : "")
      : sinTildes(marca).toLowerCase() === sinTildes(comercio).toLowerCase()
        ? "Productos " + comercio + ", varios"
        : titulo(marca) + ", varios productos";
    return { oferta, producto: mayuscula(producto), extras, hasta: null };
  });
}

async function leerFarmacity() {
  const host = "https://www.farmacity.com";
  const items = leerOfertasProducto(await productosVtex(host, 4), [
    [/tu farmacity/i, "Con Tu Farmacity"],
    [/solo web/i, "Solo online"],
  ], "Farmacity");
  if (!items.length) throw new Error("sin ofertas");
  return { descuentos: [], ofertas: grupo("farmacity", "Farmacity", "Farmacia", host + "/", items) };
}

async function leerDia() {
  const host = "https://diaonline.supermercadosdia.com.ar";
  const items = leerOfertasProducto(await productosVtex(host, 4), [], "Día");
  if (!items.length) throw new Error("sin ofertas");
  return { descuentos: [], ofertas: grupo("dia", "Día", "Súper", host + "/", items) };
}

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

function vigenciaEnTexto(texto) {
  const t = sinTildes(texto.toLowerCase());
  const num = /desde el (\d{1,2})\/(\d{1,2})\/(\d{4}) hasta el (\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(t);
  if (num) return { desde: iso(num[3], num[2], num[1]), hasta: iso(num[6], num[5], num[4]) };
  const [ini, fin] = t.split(/\s+al\s+/);
  if (!fin) return { desde: null, hasta: null };
  const mes = (s) => MESES.findIndex((m) => new RegExp("\\b" + m + "\\b").test(s)) + 1;
  const anio = (s) => Number(/\b(20\d{2})\b/.exec(s)?.[1]);
  const dFin = Number(/(\d{1,2})/.exec(fin)?.[1]);
  const mFin = mes(fin);
  const yFin = anio(fin) || anio(ini);
  const dIni = Number(/(\d{1,2})/.exec(ini)?.[1]);
  const mIni = mes(ini) || mFin;
  const yIni = anio(ini) || (mIni > mFin ? yFin - 1 : yFin);
  if (!dFin || !mFin || !yFin || !dIni || !mIni) return { desde: null, hasta: null };
  return { desde: iso(yIni, mIni, dIni), hasta: iso(yFin, mFin, dFin) };
}

function textoPlano(html) {
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(br|\/p|\/li|\/h\d|\/div|\/tr)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&middot;/g, "·")
    .replace(/&amp;/g, "&")
    .replace(/&([aeiou])acute;/gi, (_, v) => ({ a: "á", e: "é", i: "í", o: "ó", u: "ú", A: "Á", E: "É", I: "Í", O: "Ó", U: "Ú" })[v])
    .replace(/&ntilde;/g, "ñ")
    .replace(/&Ntilde;/g, "Ñ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .split("\n")
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

const SIGLAS = /\b(Modo|Bbva|Icbc|Amex|Dni|Bna|Bapro|Visa)\b/g;
const nombreMedio = (s) => titulo(s).replace(SIGLAS, (m) => (m === "Visa" ? m : m === "Bapro" ? "BaPro" : m.toUpperCase())).replace(/\bY\b/g, "y");
const pesosTope = (s) => s.replace(/\s+/g, " ").replace(/\.$/, "");

const DIAS = /^(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?)\b/i;
const LUCCIANOS = "https://tienda.luccianos.net/promocionesbancarias/";
async function leerLuccianos() {
  const lineas = textoPlano(await pedir(LUCCIANOS, "html"));
  const descuentos = [];
  lineas.forEach((linea, i) => {
    const m = /^(\d{1,2})%\s+de (reintegro|descuento|ahorro)/i.exec(linea);
    if (!m) return;
    const banco = lineas[i - 1].split(/\s+(online|sucursales)\b|\s+·\s+/i)[0].trim();
    const siguientes = lineas.slice(i + 1, i + 9);
    const dias = (siguientes[0] ?? "").split(/[,·]/)[0].trim();
    const vigencia = siguientes.find((l) => /^vigencia\b/i.test(l))?.replace(/^vigencia\s*/i, "") ?? "";
    const tope = siguientes.find((l) => /^tope\b/i.test(l))?.replace(/^tope\s*/i, "").split("·")[0].trim();
    const { desde, hasta } = vigenciaEnTexto(vigencia);
    if (!banco || !hasta) return;
    descuentos.push({
      id: "luccianos-" + sinTildes(banco).toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + m[1],
      comercio: "Lucciano's",
      categoria: "Café y helado",
      porcentaje: Number(m[1]),
      tipo: m[2].toLowerCase(),
      detalle: [banco, /^todos los d/i.test(dias) ? "Todos los días" : DIAS.test(dias) ? dias : "", tope && "Tope " + pesosTope(tope)].filter(Boolean).join(" · "),
      parcial: false,
      fuente: "Lucciano's",
      url: LUCCIANOS,
      desde,
      hasta,
    });
  });
  if (!descuentos.length) throw new Error("no encontré promociones en la página");
  return { descuentos: descuentos.filter((d) => d.hasta >= hoy), ofertas: [] };
}

const CAFE_MARTINEZ = "https://cafemartinez.com/promociones-bancarias/";
async function leerCafeMartinez() {
  const lineas = textoPlano(await pedir(CAFE_MARTINEZ, "html"));
  const inicio = lineas.findIndex((l) => /^promos medios de pago/i.test(l));
  if (inicio < 0) throw new Error("no encontré la sección de medios de pago");
  const descuentos = [];
  for (let i = inicio + 1; i < lineas.length; i++) {
    const linea = lineas[i];
    if (/^bases y condiciones/i.test(linea)) break;
    if (!linea.includes("|")) continue;
    const medio = linea.split("|")[0].trim();
    const texto = lineas.slice(i + 1).find((l) => l.length > 80) ?? "";
    const m = /(\d{1,2})\s*%\s*(?:de\s+)?(reintegro|descuento|cashback)/i.exec(texto);
    if (!medio || !m) continue;
    const { desde, hasta } = vigenciaEnTexto(texto);
    const diasM = /(?:los d[ií]as|todos los) ((?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?)(?:,? (?:y )?(?:lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bados?|domingos?))*)/i.exec(texto);
    const todos = /todos los d[ií]as/i.test(texto);
    const tope = /tope (?:de )?(?:reintegro |descuento )?(?:de )?(\$\s?[\d.]+)( mensual| semanal)?(?: por (?:usuario|cliente|persona))?(?: por (compra|semana|mes))?/i.exec(texto);
    descuentos.push({
      id: "cafemartinez-" + sinTildes(medio).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40),
      comercio: "Café Martínez",
      categoria: "Café y helado",
      porcentaje: Number(m[1]),
      tipo: m[2].toLowerCase(),
      detalle: [
        nombreMedio(medio),
        diasM ? mayuscula(diasM[1].toLowerCase()) : todos ? "Todos los días" : "",
        tope && "Tope " + [tope[1], tope[2]?.trim(), tope[3] && "por " + tope[3]].filter(Boolean).join(" "),
      ].filter(Boolean).join(" · "),
      parcial: false,
      fuente: "Café Martínez",
      url: CAFE_MARTINEZ,
      desde,
      hasta,
    });
  }
  const vigentes = descuentos.filter((d) => !d.hasta || d.hasta >= hoy);
  if (!vigentes.length) throw new Error("no encontré promociones vigentes");
  return { descuentos: vigentes, ofertas: [] };
}

const FUENTES = [
  { id: "modo", nombre: "MODO", leer: leerModo },
  { id: "carrefour", nombre: "Carrefour", leer: leerCarrefour },
  { id: "farmacity", nombre: "Farmacity", leer: leerFarmacity },
  { id: "dia", nombre: "Día", leer: leerDia },
  { id: "cafemartinez", nombre: "Café Martínez", leer: leerCafeMartinez },
  { id: "luccianos", nombre: "Lucciano's", leer: leerLuccianos },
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
