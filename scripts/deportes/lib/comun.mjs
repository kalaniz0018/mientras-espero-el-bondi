import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const TIMEOUT_MS = 20_000;
const PAUSA_MS = 150;
const UA = "mientras-espero-el-bondi/1.0 (lector de resultados; +https://github.com/kalaniz0018/mientras-espero-el-bondi)";
const HOSTS = ["https://site.api.espn.com", "https://site.web.api.espn.com"];
export const FUENTE_ESPN = { nombre: "ESPN", url: "https://www.espn.com.ar/" };

const args = process.argv.slice(2);
export const salidaPedida = (porDefecto) => args.find((a) => !a.startsWith("--")) ?? porDefecto;
export const ESTRICTO = args.includes("--estricto");

const zona = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit",
});
export const diaAR = (ms) => zona.format(new Date(ms)).replaceAll("-", "");
export const pausa = (ms = PAUSA_MS) => new Promise((r) => setTimeout(r, ms));
export const texto = (x) => (typeof x === "string" && x.trim() ? x.trim() : null);

export function ventana(atras = 2, adelante = 5) {
  const ahora = Date.now();
  const dias = Array.from({ length: atras + adelante + 1 }, (_, i) => diaAR(ahora + (i - atras) * 86_400_000));
  return { dias, desde: dias[0], hasta: dias[dias.length - 1] };
}

export const enVentana = (fecha, v) => {
  const dia = diaAR(Date.parse(fecha));
  return dia >= v.desde && dia <= v.hasta;
};

async function pedir(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const cuerpo = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 120);
    throw new Error(`HTTP ${res.status}${cuerpo ? " " + cuerpo : ""}`);
  }
  return res.json();
}

export async function espn(ruta) {
  const errores = [];
  for (const host of HOSTS) {
    try {
      const datos = await pedir(`${host}/apis/site/v2/sports/${ruta}`);
      if (!Array.isArray(datos?.events)) throw new Error("respuesta sin eventos");
      return datos;
    } catch (err) {
      errores.push(`${new URL(host).host}: ${err?.message ?? err}`);
    }
  }
  throw new Error(errores.join(" · "));
}

export async function eventosPorDia(ruta, v) {
  const eventos = new Map();
  const errores = [];
  for (const dia of v.dias) {
    try {
      const datos = await espn(`${ruta}?dates=${dia}&limit=100`);
      for (const e of datos.events) if (e?.id) eventos.set(String(e.id), e);
    } catch (err) {
      errores.push(`${dia}: ${err?.message ?? err}`);
    }
    await pausa();
  }
  if (errores.length === v.dias.length) throw new Error(errores[0]);
  return { eventos: [...eventos.values()], errores };
}

export function estadoDe(status) {
  const tipo = status?.type ?? {};
  const nombre = String(tipo.name ?? "");
  if (/POSTPONED|DELAYED/.test(nombre)) return "postergado";
  if (/CANCEL|ABANDON|FORFEIT|SUSPENDED/.test(nombre)) return "suspendido";
  if (tipo.state === "in") return "en_juego";
  if (tipo.state === "post" || tipo.completed) return "terminado";
  return "previa";
}

export function situacion(datos, v) {
  const eventos = (datos?.events ?? []).filter((e) => e?.date);
  const fechas = (estado) => eventos.filter((e) => e.status?.type?.state === estado).map((e) => new Date(e.date).toISOString()).sort();
  const jugados = fechas("post");
  const futuros = fechas("pre").filter((f) => diaAR(Date.parse(f)) > v.hasta);
  const tipo = String(datos?.leagues?.[0]?.season?.type?.name ?? "");
  const ultimo = jugados.length ? jugados[jugados.length - 1] : null;
  return {
    ultimo,
    proximo: futuros[0] ?? null,
    terminada: !futuros.length && !!ultimo && /final/i.test(tipo) && eventos.every((e) => e.status?.type?.state === "post"),
  };
}

export async function escribir(out, salida) {
  salida.eventos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify(salida));
  console.log(`Escribí ${out} (${salida.eventos.length} eventos, del ${salida.desde} al ${salida.hasta})`);
  const fallas = salida.competencias.filter((c) => !c.ok);
  if (ESTRICTO && fallas.length) {
    console.error(`No respondieron: ${fallas.map((c) => c.nombre).join(", ")}`);
    process.exit(1);
  }
}

export async function recorrer(competencias, leer) {
  const resultado = { competencias: [], eventos: [] };
  for (const comp of competencias) {
    try {
      const { eventos, extra } = await leer(comp);
      resultado.eventos.push(...eventos);
      resultado.competencias.push({ id: comp.id, nombre: comp.nombre, calendario: comp.calendario, ok: true, ...extra });
      console.log(`OK    ${comp.nombre}: ${eventos.length} eventos`);
    } catch (err) {
      resultado.competencias.push({ id: comp.id, nombre: comp.nombre, calendario: comp.calendario, ok: false, error: String(err?.message ?? err) });
      console.log(`FALLA ${comp.nombre}: ${err?.message ?? err}`);
    }
  }
  return resultado;
}
