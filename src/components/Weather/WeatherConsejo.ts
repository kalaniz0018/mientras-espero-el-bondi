// Frases de la card: preparan para salir, según la hora en que cambia el clima.
import type { HoraClima } from "./WeatherTypes";

export type Consejo = {
  frase: string;
  consejo: string;
  evolucion: { hora: number; texto: string }[];
};

const UMBRALES = {
  lluvia: 50,
  lluviaPosible: 30,
  calor: 30,
  agradable: 28,
  uvMuyAlto: 8,
  frio: 10,
  rafagas: 50,
  horaManiana: 22,
};

// Qué llevar según el clima.
const TEXTOS = {
  tormenta: [
    "Zapatillas que aguanten el agua y campera con capucha.",
    "Campera impermeable y el celu bien guardado.",
    "Calzado cerrado y abrigo con capucha.",
  ],
  lluvia: [
    "Zapatillas que aguanten el agua y el paraguas a mano.",
    "Paraguas en la mochila y campera con capucha.",
    "Llevá paraguas y calzado que resista los charcos.",
  ],
  posible: [
    "Un paraguas chico en la mochila y listo.",
    "Campera con capucha, por las dudas.",
    "Dejá el paraguas a mano.",
  ],
  calor: [
    "Agua, gorra y protector solar en la mochila.",
    "Una botella de agua y anteojos de sol.",
    "Ropa liviana, protector y algo fresco para tomar.",
  ],
  sol: [
    "Protector solar y anteojos antes de salir.",
    "Una gorra y los anteojos te van a venir bien.",
    "Ponete protector y llevá la gorra.",
  ],
  frio: [
    "Campera abrigada y bufanda.",
    "Sumá un buzo abajo de la campera.",
    "Guantes y algo para el cuello.",
  ],
  viento: [
    "Un rompeviento y, si podés, el pelo recogido.",
    "Campera liviana y anteojos para cuidar los ojos.",
    "Rompeviento, y la gorra bien ajustada.",
  ],
  niebla: [
    "Sumá una campera liviana, que la humedad se siente.",
    "Salí con unos minutos de más, que se viaja más lento.",
    "Algo de abrigo y paciencia en la parada.",
  ],
  tranquilo: [
    "Con los anteojos de sol alcanza.",
    "Calzado cómodo, que está lindo para caminar.",
    "Salí liviano, sin cargar de más.",
  ],
};

const partesArgentina = () => {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const v = (tipo: string) => p.find((x) => x.type === tipo)?.value ?? "00";
  return { dia: `${v("year")}-${v("month")}-${v("day")}`, hora: Number(v("hour")) };
};

const horaDe = (h: HoraClima) => Number(h.t.slice(11, 13));

const hayTormenta = (h: HoraClima) => (h.code ?? 0) >= 95;
const llueve = (h: HoraClima) => hayTormenta(h) || (h.pop ?? 0) >= UMBRALES.lluvia;

const cielo = (h: HoraClima) => {
  const c = h.code ?? 0;
  if (hayTormenta(h)) return "tormenta";
  if (llueve(h)) return "lluvia";
  if (c === 45 || c === 48) return "niebla";
  if (c >= 1) return "nublado";
  return "despejado";
};

// Varía de un día a otro, pero no cambia mientras mirás la card.
const delDia = (lista: string[], dia: string) =>
  lista[Math.floor(Date.parse(dia) / 86_400_000) % lista.length];

const porTemperatura = (horas: HoraClima[]) =>
  [0, 2, 4]
    .map((i) => horas[i])
    .filter(Boolean)
    .map((h) => ({ hora: horaDe(h), texto: `${Math.round(h.temp)}°` }));

const armar = (horas: HoraClima[], dia: string, maniana: boolean): Consejo => {
  const ahora = horas[0];
  const h0 = horaDe(ahora);
  const cuando = maniana ? "Mañana" : "Hoy";
  const evolucion = porTemperatura(horas);
  const salida = (frase: string, tipo: keyof typeof TEXTOS, evo = evolucion): Consejo => ({
    frase,
    consejo: delDia(TEXTOS[tipo], dia),
    evolucion: evo,
  });

  const i = horas.findIndex(llueve);
  if (i !== -1) {
    const tormenta = horas.slice(i).some(hayTormenta);
    const que = tormenta ? "la tormenta" : "la lluvia";
    const fin = horas.findIndex((h, k) => k > i && !llueve(h));
    const desde = horaDe(horas[i]);
    const evo = [
      ...(i > 0 ? [{ hora: horaDe(horas[i - 1]), texto: cielo(horas[i - 1]) }] : []),
      { hora: desde, texto: tormenta ? "tormenta" : "lluvia" },
      ...(fin !== -1 ? [{ hora: horaDe(horas[fin]), texto: "podría parar" }] : []),
    ];
    let frase: string;
    if (maniana) frase = `Mañana a las ${desde} es probable que te acompañe ${que}.`;
    else if (i === 0) {
      const ahoraEsta = tormenta ? "Ahora hay tormenta" : "Ahora está lloviendo";
      frase = fin === -1 ? `${ahoraEsta} y se espera que siga un buen rato.` : `${ahoraEsta}. Se espera que se detenga a las ${horaDe(horas[fin])}.`;
    } else if (i === 1) frase = `Si salís ahora, es probable que no te mojes. Se espera ${que} a las ${desde}.`;
    else frase = `Hasta las ${desde - 1} no se espera lluvia. Desde las ${desde} es probable que te acompañe ${que}.`;
    return salida(frase, tormenta ? "tormenta" : "lluvia", evo);
  }

  const dudosa = horas.find((h) => (h.pop ?? 0) >= UMBRALES.lluviaPosible);
  if (dudosa)
    return salida(
      `${maniana ? "Mañana a" : "A"} las ${horaDe(dudosa)} quizás te cruces con unas gotas.`,
      "posible",
      [...(dudosa !== ahora ? [{ hora: h0, texto: cielo(ahora) }] : []), { hora: horaDe(dudosa), texto: "puede llover" }],
    );

  const despiertos = horas.filter((h) => horaDe(h) >= 6);
  const calor = despiertos.findIndex((h) => (h.feels ?? 0) >= UMBRALES.calor);
  if (calor !== -1) {
    const fresco = despiertos.find((h, k) => k > calor && (h.feels ?? 99) <= UMBRALES.agradable);
    const pico = Math.round(Math.max(...despiertos.map((h) => h.feels ?? 0)));
    const f = fresco ? horaDe(fresco) : null;
    const [momento, articulo] = h0 < 12 ? ["día caluroso", "un"] : h0 < 19 ? ["tarde calurosa", "una"] : ["noche calurosa", "una"];
    const frase = maniana
      ? `Mañana se espera un día caluroso, con ${pico}° de sensación.`
      : f === null
        ? `Se espera ${articulo} ${momento}, con ${pico}° de sensación.`
        : `Se espera ${articulo} ${momento}. Desde las ${f} sería más agradable caminar.`;
    return salida(frase, "calor");
  }

  const frio = despiertos.find((h) => (h.feels ?? 99) <= UMBRALES.frio);
  if (frio)
    return salida(`${maniana ? "Mañana a" : "A"} las ${horaDe(frio)} se esperan ${Math.round(frio.feels ?? 0)}°. Que te encuentre con abrigo.`, "frio");

  const sol = despiertos.filter((h) => (h.uv ?? 0) >= UMBRALES.uvMuyAlto);
  if (sol.length)
    return salida(`${cuando} se espera sol fuerte hasta las ${horaDe(sol[sol.length - 1]) + 1}.`, "sol");

  const viento = horas.find((h) => (h.gust ?? 0) >= UMBRALES.rafagas);
  if (viento)
    return salida(`${maniana ? "Mañana a" : "A"} las ${horaDe(viento)} podría hacerse notar el viento.`, "viento");

  const niebla = horas.slice(0, 6).find((h) => h.code === 45 || h.code === 48);
  if (niebla) return salida(`${maniana ? "Mañana a" : "A"} las ${horaDe(niebla)} podrías cruzarte con niebla.`, "niebla");

  return salida(`${cuando} el clima está de tu lado.`, "tranquilo");
};

export const consejoDelMomento = (horas: HoraClima[]): Consejo | null => {
  const { dia, hora } = partesArgentina();
  const desde = `${dia}T${String(hora).padStart(2, "0")}`;
  const maniana = hora >= UMBRALES.horaManiana;
  const proximas = horas.filter((h) =>
    maniana
      ? !h.t.startsWith(dia) && h.t > desde && horaDe(h) >= 6
      : h.t.startsWith(dia) && h.t.slice(0, 13) >= desde,
  );
  return proximas.length ? armar(proximas, dia, maniana) : null;
};

const DURO = "\u00a0";

export const sinCortes = (texto: string) =>
  texto
    .replace(/(\d)\s+(?=(h|km\/h|%|°)(?![\p{L}]))/gu, "$1" + DURO)
    .replace(/\b(las|a|de|y|entre|del|al|en)\s+(?=\d)/giu, "$1" + DURO)
    .replace(/\s+(\S+)\s*$/u, DURO + "$1");
