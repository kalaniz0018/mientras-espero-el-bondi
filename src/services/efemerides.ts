import { getJson } from "../hooks/useCachedFetch";

type WikiPage = {
  normalizedtitle?: string;
  titles?: { normalized?: string };
  thumbnail?: { source?: string };
  content_urls?: { desktop?: { page?: string }; mobile?: { page?: string } };
};
type WikiEvent = { year?: number; text?: string; pages?: WikiPage[] };
type OnThisDay = { events?: WikiEvent[] };

export type Categoria = "Argentina" | "Mundo" | "Deportes";

export type Efemeride = {
  year: number;
  text: string;
  link?: string;
  categoria: Categoria;
};

export const EFEMERIDES_CACHE_PREFIX = "efemerides-";
export const EFEMERIDES_TTL_MS = 24 * 60 * 60_000;

const normalizar = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const ARGENTINA =
  /\bargentin|buenos aires|\bcordoba\b|\brosario\b|mendoza|tucuman|patagonia|malvinas|rio de la plata|\bperon\b|alfonsin|sarmiento|belgrano|san martin|\bmitre\b|yrigoyen|frondizi|\billia\b|menem|kirchner|macri|milei|borges|cortazar|gardel|piazzolla|favaloro|conicet|\bypf\b|mar del plata|bahia blanca|ushuaia|tierra del fuego|virreinato del rio/;

const DEPORTES =
  /futbol|copa del mundo|copa mundial|mundial de futbol|copa america|libertadores|maradona|\bmessi\b|seleccion argentina|juegos olimpicos|olimpiada|medalla de oro|\btenis\b|wimbledon|roland garros|\bboxeo\b|campeonato mundial|campeon mundial|formula 1|fangio|boca juniors|river plate|\bnba\b|\brugby\b|los pumas|las leonas|\bfifa\b|sabatini|ginobili|monzon/;

const CONOCIDO =
  /guerra mundial|independencia|revolucion|constitucion|presidente|\bpapa\b|nobel|\bluna\b|tratado|se funda|fundacion|descubr|primera vez|asesinad|golpe de estado|inaugura|se estrena|muro de berlin|naciones unidas|\bonu\b|internet|\bnasa\b|apolo|beatles|einstein|napoleon|kennedy/g;

const FLOJO =
  /tormenta|temporal|granizo|inundacion|lluvia|incendio|accidente|choque|descarril|naufrag|se estrella|derrumbe|explosion|tornado|huracan|ola de calor|nevada|terremoto|sismo/;

const FERIADO_DEL_DIA: Record<string, RegExp> = {
  "03-24": /golpe de estado|dictadura|videla/,
  "04-02": /malvinas/,
  "05-01": /trabajador/,
  "05-25": /revolucion de mayo|primera junta|cabildo/,
  "06-17": /guemes/,
  "06-20": /belgrano|bandera/,
  "07-09": /independencia|congreso de tucuman/,
  "08-17": /san martin/,
  "10-12": /cristobal colon|descubrimiento de america/,
  "11-20": /vuelta de obligado/,
  "12-08": /inmaculada/,
  "12-25": /navidad|nacimiento de jesus/,
};

const ABREVIATURA =
  /(?:^|[\s(])(?:gral|dr|dra|sr|sra|sto|sta|pte|cnel|tte|cap|gob|av|ing|lic|prof|mons|fray|hno|hnos|etc|aprox|vs|ee|uu|núm|nro|a\. c|d\. c|[a-záéíóúñ])$/i;

function primeraFrase(s: string): string {
  const fin = /[.!?](?=\s+[A-ZÁÉÍÓÚÑ¿¡«"])/g;
  let m: RegExpExecArray | null;
  while ((m = fin.exec(s))) {
    const antes = s.slice(0, m.index);
    if (!ABREVIATURA.test(antes)) return s.slice(0, m.index + 1);
  }
  return s;
}

function limpiar(s: string): string {
  const sinNotas = s
    .replace(/\s*\[[^\]]*\]/g, "")
    .replace(/\s*\(([^)]*)\)/g, (todo, adentro: string) => (adentro.length > 30 ? "" : todo))
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/\s{2,}/g, " ")
    .trim();
  const frase = primeraFrase(sinNotas);
  const conMayuscula = frase.charAt(0).toUpperCase() + frase.slice(1);
  return /[.!?…]$/.test(conMayuscula) ? conMayuscula : `${conMayuscula}.`;
}

function elegirLink(pages: WikiPage[] = []): string | undefined {
  const titulo = (p: WikiPage) => p.titles?.normalized ?? p.normalizedtitle ?? "";
  const buena = pages.find((p) => !/^\d+$/.test(titulo(p).trim())) ?? pages[0];
  return buena?.content_urls?.mobile?.page ?? buena?.content_urls?.desktop?.page;
}

const MAX_LETRAS = 72;

function acortar(s: string): string {
  if (s.length <= MAX_LETRAS) return s;
  const cortes = /[,;:](?=\s)|\s(?=(?:tras|luego de|después de|mientras|aunque|donde|cuando)\s)/g;
  let mejor = -1;
  let m: RegExpExecArray | null;
  while ((m = cortes.exec(s))) {
    if (m.index >= 40 && m.index < MAX_LETRAS) mejor = m.index;
  }
  return mejor === -1 ? s : `${s.slice(0, mejor).trim()}.`;
}

type Candidato = Efemeride & { puntaje: number };

function puntuar(e: WikiEvent, completo: string, texto: string, norm: string): number {
  const pages = e.pages ?? [];
  const year = e.year ?? 0;
  let p = Math.min(pages.length, 5) * 2;
  if (pages.some((pg) => pg.thumbnail?.source)) p += 3;
  p += Math.min((norm.match(CONOCIDO) ?? []).length, 2) * 6;
  if (ARGENTINA.test(norm)) p += 4;
  if (FLOJO.test(norm)) p -= 10;
  p += year >= 2010 ? 0 : year >= 1950 ? 4 : year >= 1900 ? 3 : year >= 1800 ? 1 : -4;
  p += completo.length <= MAX_LETRAS ? 6 : texto.length <= MAX_LETRAS ? 2 : -15;
  return p;
}

export function elegirEfemerides(events: WikiEvent[], mmdd: string): Efemeride[] {
  const excluir = FERIADO_DEL_DIA[mmdd];
  const candidatos: Candidato[] = events
    .filter((e) => typeof e.year === "number" && e.text)
    .filter((e) => !excluir || !excluir.test(normalizar(e.text!)))
    .map((e) => {
      const completo = limpiar(e.text!);
      const text = acortar(completo);
      const norm = normalizar(e.text!);
      const categoria: Categoria = DEPORTES.test(norm)
        ? "Deportes"
        : ARGENTINA.test(norm)
          ? "Argentina"
          : "Mundo";
      return { year: e.year!, text, link: elegirLink(e.pages), categoria, puntaje: puntuar(e, completo, text, norm) };
    })
    .sort((a, b) => b.puntaje - a.puntaje || b.year - a.year);

  const elegidos: Candidato[] = [];
  const tomar = (c?: Candidato) => {
    if (c && !elegidos.includes(c)) elegidos.push(c);
  };

  tomar(candidatos.find((c) => c.categoria === "Argentina"));
  tomar(candidatos.find((c) => c.categoria === "Mundo"));
  const deporte = candidatos.find((c) => c.categoria === "Deportes");
  if (deporte) tomar(deporte);
  else {
    const resto = candidatos.filter((c) => !elegidos.includes(c));
    const entra = resto.filter((c) => c.text.length <= MAX_LETRAS);
    tomar(entra.find((c) => c.year >= 1950) ?? entra[0] ?? resto[0]);
  }
  for (const c of candidatos) {
    if (elegidos.length >= 3) break;
    tomar(c);
  }

  return elegidos
    .slice(0, 3)
    .sort((a, b) => a.year - b.year)
    .map((c) => ({ year: c.year, text: c.text, link: c.link, categoria: c.categoria }));
}

export async function fetchEfemerides(fecha: Date, signal: AbortSignal): Promise<Efemeride[]> {
  const mm = String(fecha.getMonth() + 1).padStart(2, "0");
  const dd = String(fecha.getDate()).padStart(2, "0");
  const data = await getJson<OnThisDay>(
    `https://api.wikimedia.org/feed/v1/wikipedia/es/onthisday/events/${mm}/${dd}`,
    signal
  );
  return elegirEfemerides(data.events ?? [], `${mm}-${dd}`);
}

export function borrarEfemeridesViejas(claveDeHoy: string) {
  try {
    const viejas: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(`meeb:cache:${EFEMERIDES_CACHE_PREFIX}`) && k !== `meeb:cache:${claveDeHoy}`) {
        viejas.push(k);
      }
    }
    viejas.forEach((k) => localStorage.removeItem(k));
  } catch {
    return;
  }
}

export function haceCuanto(year: number, hoy: Date): string {
  const n = year < 0 ? hoy.getFullYear() - year - 1 : hoy.getFullYear() - year;
  if (n <= 0) return "este año";
  if (n === 1) return "hace 1 año";
  return `hace ${n.toLocaleString("es-AR")} años`;
}

export function formatearAnio(year: number): string {
  return year < 0 ? `${Math.abs(year)} a. C.` : String(year);
}
