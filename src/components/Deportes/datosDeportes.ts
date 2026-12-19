export type Estado = "previa" | "en_juego" | "terminado" | "postergado" | "suspendido" | "sin_dato";

export type Participante = {
  id: string;
  nombre: string;
  corto: string;
  logo: string | null;
  local: boolean;
  marcador: string | null;
  penales: string | null;
  ganador: boolean;
  nota?: string | null;
  pais?: string | null;
  sets?: { games: number; tiebreak: number | null; gano: boolean }[];
  parciales?: number[];
};

export type Detalle = {
  tipo: "gol" | "sesion";
  nombre?: string;
  fecha?: string | null;
  minuto: string | null;
  jugador: string | null;
  participante: string | null;
  extra: string | null;
};

export type Evento = {
  id: string;
  competencia: string;
  fecha: string;
  estado: Estado;
  momento?: string | null;
  torneo?: { nombre: string; ronda: string | null; lugar: string | null };
  participantes: Participante[];
  detalle: Detalle[];
  url: string | null;
};

export type Competencia = {
  id: string;
  nombre: string;
  ok: boolean;
  calendario?: string;
  ultimo?: string | null;
  ultimoNombre?: string | null;
  proximo?: string | null;
  terminada?: boolean;
};

export type DatosDeporte = {
  version: 1;
  deporte: string;
  generado: string;
  fuente: { nombre: string; url: string };
  desde: string;
  hasta: string;
  competencias: Competencia[];
  eventos: Evento[];
  tablas?: TablasF1 | null;
};

export type PilotoF1 = {
  posicion: number;
  nombre: string;
  corto: string;
  equipo: string;
  puntos: number;
  victorias: number;
  bandera: string | null;
  pais: string | null;
  argentino: boolean;
};

export type TablasF1 = {
  temporada: number;
  ronda: number;
  total: number;
  terminada: boolean;
  pilotos: PilotoF1[];
  equipos: { posicion: number; nombre: string; puntos: number; victorias: number }[];
  ultimaCarrera: Evento | null;
};

export const MAX_FILAS = 4;

export const LIGAS_FUTBOL = [
  { id: "arg.1", nombre: "Liga Profesional" },
  { id: "arg.copa", nombre: "Copa Argentina" },
  { id: "conmebol.libertadores", nombre: "Libertadores" },
  { id: "conmebol.sudamericana", nombre: "Sudamericana" },
  { id: "eng.1", nombre: "Premier League" },
  { id: "esp.1", nombre: "LaLiga" },
];

const URL_PUBLICADA = "https://kalaniz0018.github.io/mientras-espero-el-bondi/";

const esDatos = (x: unknown): x is DatosDeporte =>
  !!x && (x as DatosDeporte).version === 1 && Array.isArray((x as DatosDeporte).eventos) && Array.isArray((x as DatosDeporte).competencias);

async function pedir(url: string, signal: AbortSignal) {
  const res = await fetch(url, { signal, cache: "no-cache" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const datos: unknown = await res.json();
  if (!esDatos(datos)) throw new Error("formato inesperado");
  return datos;
}

export async function traerDeporte(archivo: string, signal: AbortSignal) {
  try {
    return await pedir(import.meta.env.BASE_URL + archivo, signal);
  } catch (err) {
    if (!import.meta.env.DEV || signal.aborted) throw err;
    return pedir(URL_PUBLICADA + archivo, signal);
  }
}

const ZONA = "America/Argentina/Buenos_Aires";
const formatoDia = new Intl.DateTimeFormat("sv-SE", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" });
const formatoHora = new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hour12: false });
const formatoSemana = new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, weekday: "short" });

export const diaAR = (fecha: Date | string | number) => formatoDia.format(new Date(fecha));
export const horaAR = (fecha: Date | string | number) => formatoHora.format(new Date(fecha));

const sumarDias = (dia: string, n: number) => diaAR(Date.parse(dia + "T12:00:00-03:00") + n * 86_400_000);

export function diaTexto(fecha: string, ahora: number) {
  const dia = diaAR(fecha);
  const hoy = diaAR(ahora);
  if (dia === hoy) return "Hoy";
  if (dia === sumarDias(hoy, 1)) return "Mañana";
  if (dia === sumarDias(hoy, -1)) return "Ayer";
  const [, mes, d] = dia.split("-");
  const semana = formatoSemana.format(new Date(fecha)).replace(".", "");
  return semana.charAt(0).toUpperCase() + semana.slice(1) + " " + Number(d) + "/" + Number(mes);
}

export const fechaCorta = (yyyymmdd: string) => Number(yyyymmdd.slice(6, 8)) + "/" + Number(yyyymmdd.slice(4, 6));

export function haceTexto(generado: string, ahora: number) {
  const min = Math.max(0, Math.round((ahora - Date.parse(generado)) / 60_000));
  if (min < 1) return "recién";
  if (min < 60) return "hace " + min + " min";
  const horas = Math.round(min / 60);
  if (horas < 24) return "hace " + horas + (horas === 1 ? " hora" : " horas");
  return "el " + diaAR(generado).split("-").reverse().slice(0, 2).map(Number).join("/");
}

function grupo(e: Evento, hoy: string, ahora: number) {
  if (e.estado === "en_juego") return 0;
  if (diaAR(e.fecha) === hoy) return 1;
  if (Date.parse(e.fecha) > ahora) return 2;
  return 3;
}

export function ordenar(eventos: Evento[], ahora: number) {
  const hoy = diaAR(ahora);
  return [...eventos].sort((a, b) => {
    const ga = grupo(a, hoy, ahora);
    const gb = grupo(b, hoy, ahora);
    if (ga !== gb) return ga - gb;
    const diferencia = a.fecha.localeCompare(b.fecha);
    return ga === 3 ? -diferencia : diferencia;
  });
}

export const ESTADO_TEXTO = {
  en_juego: "En juego",
  terminado: "Terminado",
  postergado: "Postergado",
  suspendido: "Suspendido",
  sin_dato: "Sin resultado",
};

export function textoAccesible(evento: Evento, liga: string, ahora: number) {
  const [local, visitante] = evento.participantes;
  const marcador = local.marcador != null && visitante.marcador != null ? ` ${local.marcador} a ${visitante.marcador}` : "";
  const estado = evento.estado === "previa" ? `${diaTexto(evento.fecha, ahora)} a las ${horaAR(evento.fecha)}` : ESTADO_TEXTO[evento.estado];
  return `${local.nombre} contra ${visitante.nombre}${marcador}. ${estado}. ${liga}.`;
}

const formatoLargo = new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, weekday: "long", day: "numeric", month: "long" });

export const diaMes = (fecha: string) => diaAR(fecha).split("-").reverse().slice(0, 2).map(Number).join("/");

export function avisoSinEventos(c: Competencia, que: "partidos" | "torneos") {
  if (c.proximo) return `No hay ${que} estos días. Próximo: ${formatoLargo.format(new Date(c.proximo))}.`;
  const partes = [c.terminada ? "Terminó la temporada." : `No hay ${que} estos días.`];
  if (c.ultimo && c.ultimoNombre) partes.push(`Último torneo: ${c.ultimoNombre}, terminó el ${diaMes(c.ultimo)}.`);
  else if (c.ultimo) partes.push(`Último partido: ${diaMes(c.ultimo)}.`);
  partes.push("Todavía no tenemos la fecha de regreso.");
  return partes.join(" ");
}

export function prioridad(eventos: Evento[], ahora: number) {
  if (eventos.some((e) => e.estado === "en_juego")) return 0;
  const hoy = diaAR(ahora);
  if (eventos.some((e) => diaAR(e.fecha) === hoy)) return 1;
  return eventos.length ? 2 : 3;
}

export const eventosFutbol = (datos: DatosDeporte, elegidas: string[]) =>
  datos.eventos.filter((e) => elegidas.includes(e.competencia) && e.participantes.length === 2);
