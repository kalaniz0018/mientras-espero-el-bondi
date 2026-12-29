// Respaldo de Deportes con los datos ya publicados: si una fuente falla, no se pierde lo anterior.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const TIMEOUT_MS = 20_000;
const hayDatos = (d) => d?.competencias?.some((c) => c.ok);

export async function traerPrevio(url) {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return null;
    const datos = await res.json();
    return datos?.version === 1 && hayDatos(datos) ? datos : null;
  } catch {
    return null;
  }
}

export const consultadoHace = (datos) => Date.now() - Date.parse(datos.intentado ?? datos.generado);

export async function guardar(archivo, datos) {
  await mkdir(dirname(archivo), { recursive: true });
  await writeFile(archivo, JSON.stringify(datos));
}

export async function completar(archivo, previo, corrio) {
  let nuevo = null;
  if (corrio) {
    try {
      nuevo = JSON.parse(await readFile(archivo, "utf8"));
    } catch {
      nuevo = null;
    }
  }

  // Falló todo: queda lo anterior, con su fecha original.
  if (!hayDatos(nuevo)) {
    await guardar(archivo, { ...previo, intentado: new Date().toISOString() });
    console.log(`Uso los datos anteriores (${previo.generado})`);
    return;
  }

  // Falló una parte: se recupera solo esa competencia.
  const recuperadas = new Set();
  nuevo.competencias = nuevo.competencias.map((c) => {
    const anterior = !c.ok && previo.competencias.find((p) => p.id === c.id && p.ok);
    if (!anterior) return c;
    recuperadas.add(c.id);
    return anterior;
  });
  if (!recuperadas.size) return;
  nuevo.eventos.push(...previo.eventos.filter((e) => recuperadas.has(e.competencia)));
  nuevo.eventos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  await guardar(archivo, nuevo);
  console.log(`Recupero de los datos anteriores: ${[...recuperadas].join(", ")}`);
}
