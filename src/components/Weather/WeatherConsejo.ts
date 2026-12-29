// Frases de la card: qué pasa ahora, qué viene y qué llevar.
import type { HoraClima, WeatherData } from "./WeatherTypes";

export type Consejo = {
  frase: string;
  viene?: string;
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
  fresco: 17,
  cambio: 5,
  rafagas: 50,
  horaNoche: 22,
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
  nocheTranquila: [
    "Salí liviano, sin cargar de más.",
    "Calzado cómodo y a disfrutar la noche.",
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
const sensacion = (h: HoraClima) => Math.round(h.feels ?? h.temp);

// Códigos de Open-Meteo.
const esTormenta = (c = 0) => c >= 95;
const esLlovizna = (c = 0) => c >= 51 && c <= 57;
const esNieve = (c = 0) => (c >= 71 && c <= 77) || c === 85 || c === 86;
const esLluvia = (c = 0) => (c >= 61 && c <= 67) || (c >= 80 && c <= 82);
const esNiebla = (c = 0) => c === 45 || c === 48;
const cae = (c = 0) => esTormenta(c) || esLlovizna(c) || esLluvia(c) || esNieve(c);

const llueve = (h: HoraClima) => cae(h.code) || (h.pop ?? 0) >= UMBRALES.lluvia;
const podriaLlover = (h: HoraClima) => (h.pop ?? 0) >= UMBRALES.lluviaPosible;
const haySolFuerte = (h: HoraClima) => (h.uv ?? 0) >= UMBRALES.uvMuyAlto;
const hayViento = (h: HoraClima) => (h.gust ?? 0) >= UMBRALES.rafagas;

const cielo = (h: HoraClima) => {
  if (esTormenta(h.code)) return "tormenta";
  if (llueve(h)) return "lluvia";
  if (esNiebla(h.code)) return "niebla";
  return (h.code ?? 0) >= 1 ? "nublado" : "despejado";
};

// Varía de un día a otro, pero no cambia mientras mirás la card.
const delDia = (lista: string[], dia: string) =>
  lista[Math.floor(Date.parse(dia) / 86_400_000) % lista.length];

// Lo que está pasando ahora: se dice como un hecho.
const fraseDeAhora = (data: WeatherData, feels: number, sol: boolean) => {
  const c = data.code;
  if (esTormenta(c)) return "Ahora hay tormenta.";
  if (esLlovizna(c)) return "Ahora está lloviznando.";
  if (esLluvia(c)) return "Ahora está lloviendo.";
  if (esNieve(c)) return "Ahora está nevando.";
  if (esNiebla(c)) return "Ahora hay niebla.";
  if (feels >= UMBRALES.calor) return `Hace mucho calor: se sienten ${feels}°.`;
  if (feels <= UMBRALES.frio) return `Hace frío: se sienten ${feels}°.`;
  if ((data.gust ?? 0) >= UMBRALES.rafagas) return "Hay mucho viento.";
  if (sol) return "El sol está fuerte.";
  if (feels <= UMBRALES.fresco) return "Está fresco para salir.";
  return data.isDay ? "Está lindo para salir." : "Linda noche para salir.";
};

const resumenDeManiana = (horas: HoraClima[]) => {
  if (!horas.length) return undefined;
  const lluvia = horas.find(llueve);
  if (lluvia)
    return `Mañana se espera ${esTormenta(lluvia.code) ? "tormenta" : "lluvia"} a las ${horaDe(lluvia)}.`;
  if (horas.some(podriaLlover)) return "Mañana podría llover.";
  const maxima = Math.max(...horas.map(sensacion));
  if (maxima >= UMBRALES.calor) return `Mañana se espera calor, hasta ${maxima}°.`;
  const temprano = sensacion(horas[0]);
  if (temprano <= UMBRALES.frio) return `Mañana arranca frío, con ${temprano}°.`;
  if (temprano <= UMBRALES.fresco) return `Mañana arranca fresco, con ${temprano}°.`;
  return `Mañana arranca con ${temprano}°.`;
};

// Lo que viene: un solo aviso, el más importante, y siempre como pronóstico.
const loQueViene = (data: WeatherData, feels: number, yaHaySol: boolean, luego: HoraClima[]) => {
  const lluvia = luego.find(llueve);
  if (lluvia)
    return `Se espera ${esTormenta(lluvia.code) ? "tormenta" : "lluvia"} a las ${horaDe(lluvia)}.`;
  const gotas = luego.find(podriaLlover);
  if (gotas) return `Podría llover a las ${horaDe(gotas)}.`;

  if (feels < UMBRALES.calor) {
    const calor = luego.find((h) => sensacion(h) >= UMBRALES.calor);
    if (calor) return `Desde las ${horaDe(calor)} sube el calor.`;
  } else {
    const alivio = luego.find((h) => sensacion(h) <= UMBRALES.agradable);
    if (alivio) return `Desde las ${horaDe(alivio)} afloja el calor.`;
  }
  const fresco = luego.find((h) => feels - sensacion(h) >= UMBRALES.cambio);
  if (fresco && feels < UMBRALES.calor) return `Desde las ${horaDe(fresco)} refresca.`;

  const sol = data.isDay && !yaHaySol ? luego.find(haySolFuerte) : undefined;
  if (sol) return `Desde las ${horaDe(sol)} el sol podría estar fuerte.`;
  const viento = (data.gust ?? 0) < UMBRALES.rafagas ? luego.find(hayViento) : undefined;
  if (viento) return `A las ${horaDe(viento)} podría haber viento.`;
  const niebla = esNiebla(data.code) ? undefined : luego.slice(0, 6).find((h) => esNiebla(h.code));
  if (niebla) return `A las ${horaDe(niebla)} podría haber niebla.`;
  return undefined;
};

export const consejoDelMomento = (data: WeatherData): Consejo | null => {
  const { dia, hora } = partesArgentina();
  const inicio = `${dia}T${String(hora).padStart(2, "0")}`;
  const desdeAhora = data.hours.filter((h) => h.t.slice(0, 13) >= inicio);
  if (!desdeAhora.length) return null;

  const [actual, ...siguientes] = desdeAhora;
  const esNoche = hora >= UMBRALES.horaNoche;
  // De noche "lo que viene" es mañana; las próximas horas solo sirven para la lluvia en curso.
  const luego = esNoche ? [] : siguientes.filter((h) => h.t.startsWith(dia)).slice(0, 12);
  const cercanas = luego.slice(0, 8);

  const feels = Math.round(data.feelsLike ?? data.temperature);
  const lloviendo = cae(data.code);
  const solAhora = data.isDay && haySolFuerte(actual);

  const frase = fraseDeAhora(data, feels, solAhora);

  let viene: string | undefined;
  let evolucion = [0, 2, 4]
    .map((i) => desdeAhora[i])
    .filter(Boolean)
    .map((h) => ({ hora: horaDe(h), texto: `${Math.round(h.temp)}°` }));

  const proximaLluvia = luego.findIndex(llueve);
  const gotas = luego.find(podriaLlover);

  if (lloviendo) {
    const que = esTormenta(data.code) ? "La tormenta" : esLlovizna(data.code) ? "La llovizna" : esNieve(data.code) ? "La nieve" : "La lluvia";
    const fin = siguientes.slice(0, 12).find((h) => !llueve(h));
    viene = fin ? `${que} podría parar a las ${horaDe(fin)}.` : "Se espera que siga un buen rato.";
    evolucion = [
      { hora: horaDe(actual), texto: esTormenta(data.code) ? "tormenta" : "lluvia" },
      ...(fin ? [{ hora: horaDe(fin), texto: "podría parar" }] : []),
    ];
  } else if (esNoche) {
    viene = resumenDeManiana(
      data.hours.filter((h) => !h.t.startsWith(dia) && h.t.slice(0, 13) > inicio && horaDe(h) >= 6 && horaDe(h) <= 21),
    );
  } else {
    viene = loQueViene(data, feels, solAhora, luego);
    if (proximaLluvia !== -1) {
      const lluvia = luego[proximaLluvia];
      const antes = proximaLluvia > 0 ? luego[proximaLluvia - 1] : actual;
      const fin = luego.slice(proximaLluvia + 1).find((h) => !llueve(h));
      evolucion = [
        { hora: horaDe(antes), texto: cielo(antes) },
        { hora: horaDe(lluvia), texto: esTormenta(lluvia.code) ? "tormenta" : "lluvia" },
        ...(fin ? [{ hora: horaDe(fin), texto: "podría parar" }] : []),
      ];
    } else if (gotas) {
      evolucion = [
        { hora: horaDe(actual), texto: cielo(actual) },
        { hora: horaDe(gotas), texto: "puede llover" },
      ];
    }
  }

  // Qué llevar: junta lo de ahora con lo que viene.
  const moja = lloviendo || proximaLluvia !== -1;
  const posible = !moja && gotas !== undefined;
  const calor = feels >= UMBRALES.calor || cercanas.some((h) => sensacion(h) >= UMBRALES.calor);
  const frio = feels <= UMBRALES.frio || cercanas.some((h) => sensacion(h) <= UMBRALES.frio);
  const viento = (data.gust ?? 0) >= UMBRALES.rafagas || cercanas.some(hayViento);
  const sol = solAhora || (data.isDay && cercanas.some(haySolFuerte));
  const fresco = feels <= UMBRALES.fresco;
  const refresca = cercanas.some((h) => feels - sensacion(h) >= UMBRALES.cambio && sensacion(h) <= UMBRALES.fresco);
  const elegir = (tipo: keyof typeof TEXTOS) => delDia(TEXTOS[tipo], dia);

  const consejo =
    moja && viento ? "Mejor campera impermeable que paraguas."
    : moja && frio ? "Abrigo con capucha y paraguas."
    : moja && calor ? "Ropa liviana y paraguas."
    : posible && calor ? "Agua para el calor y el paraguas a mano."
    : frio && viento ? "Campera que corte el viento y bufanda."
    : frio && posible ? "Abrigo con capucha, por las dudas."
    : moja ? elegir(esTormenta(data.code) || (proximaLluvia !== -1 && esTormenta(luego[proximaLluvia].code)) ? "tormenta" : "lluvia")
    : calor ? (data.isDay ? elegir("calor") : "Agua y ropa liviana.")
    : frio ? elegir("frio")
    : posible ? elegir("posible")
    : sol ? elegir("sol")
    : viento ? elegir("viento")
    : esNiebla(data.code) ? elegir("niebla")
    : refresca ? "Sumá un abrigo para la vuelta."
    : fresco ? "Una campera liviana va bien."
    : elegir(data.isDay ? "tranquilo" : "nocheTranquila");

  return { frase, viene, consejo, evolucion };
};

const DURO = "\u00a0";

export const sinCortes = (texto: string) =>
  texto
    .replace(/(\d)\s+(?=(h|km\/h|%|°)(?![\p{L}]))/gu, "$1" + DURO)
    .replace(/\b(las|a|de|y|entre|del|al|en)\s+(?=\d)/giu, "$1" + DURO)
    .replace(/\s+(\S+)\s*$/u, DURO + "$1");
