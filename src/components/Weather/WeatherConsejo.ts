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

const TEXTOS = {
  tormenta: [
    "Calzado que aguante y algo impermeable, que se viene brava.",
    "Hoy el paraguas chiquito no alcanza: campera con capucha.",
    "Celu cargado y guardado, y zapatillas que no te importe mojar.",
  ],
  lluvia: [
    "Meté el paraguas en la mochila y andá tranqui.",
    "Campera con capucha y listo, que no te frene.",
    "Zapatillas que aguanten el agua y el paraguas a mano.",
  ],
  posible: [
    "Un paraguas chico en la mochila y te sacás la duda.",
    "Puede que ni caiga, pero la campera con capucha no pesa.",
    "Dejá el paraguas a mano por las dudas.",
  ],
  calor: [
    "Botella de agua y lo más fresco que tengas.",
    "Remera liviana, agua encima y a buscar la sombra.",
    "Protector antes de salir y agua para el viaje.",
  ],
  sol: [
    "Protector y anteojos antes de cerrar la puerta.",
    "Una gorra en la mochila te salva la caminata.",
    "Ponete protector aunque no parezca para tanto.",
  ],
  frio: [
    "Campera abrigada y algo para el cuello.",
    "Salí en capas: después te sacás, pero ahora abrigate.",
    "Las manos a los bolsillos o llevá guantes.",
  ],
  viento: [
    "Nada de gorra suelta y ojo con el paraguas.",
    "Rompeviento y pelo atado, que sopla.",
    "Guardá bien los papeles y agarrate la gorra.",
  ],
  niebla: [
    "Salí unos minutos antes, que se viaja más lento.",
    "Cruzá con cuidado, que se ve poco.",
    "Paciencia en la parada: con niebla todo va más despacio.",
  ],
  tranquilo: [
    "Nada raro para cargar: salí liviano.",
    "Lindo para bajarte una parada antes y caminar.",
    "Guardá el paraguas, que hoy no hace falta.",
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
    const que = tormenta ? "hay tormenta" : "llueve";
    const fin = horas.findIndex((h, k) => k > i && !llueve(h));
    const desde = horaDe(horas[i]);
    const evo = [
      ...(i > 0 ? [{ hora: horaDe(horas[i - 1]), texto: cielo(horas[i - 1]) }] : []),
      { hora: desde, texto: tormenta ? "tormenta" : "lluvia" },
      ...(fin !== -1 ? [{ hora: horaDe(horas[fin]), texto: "para" }] : []),
    ];
    let frase: string;
    if (maniana) frase = `Mañana desde las ${desde} ${que}. Dejá todo listo esta noche.`;
    else if (i === 0)
      frase =
        fin === -1
          ? `Ahora ${que} y va a seguir un rato largo.`
          : `Ahora ${que}. Si salís a las ${horaDe(horas[fin])}, ya paró.`;
    else if (i === 1) frase = `Salí ya y te salvás: desde las ${desde} ${que}.`;
    else frase = `Si salís a las ${desde - 1}, te salvás. Desde las ${desde} ${que}.`;
    return salida(frase, tormenta ? "tormenta" : "lluvia", evo);
  }

  const dudosa = horas.find((h) => (h.pop ?? 0) >= UMBRALES.lluviaPosible);
  if (dudosa)
    return salida(
      `${cuando} a las ${horaDe(dudosa)} puede caer algo de agua.`,
      "posible",
      [...(dudosa !== ahora ? [{ hora: h0, texto: cielo(ahora) }] : []), { hora: horaDe(dudosa), texto: "puede llover" }],
    );

  const despiertos = horas.filter((h) => horaDe(h) >= 6);
  const calor = despiertos.findIndex((h) => (h.feels ?? 0) >= UMBRALES.calor);
  if (calor !== -1) {
    const fresco = despiertos.find((h, k) => k > calor && (h.feels ?? 99) <= UMBRALES.agradable);
    const pico = Math.round(Math.max(...despiertos.map((h) => h.feels ?? 0)));
    const f = fresco ? horaDe(fresco) : null;
    const frase =
      maniana || f === null
        ? `${cuando} el calor aprieta: se siente como ${pico}°.`
        : f - 2 > h0
          ? `Si salís a las ${f - 2}, todavía pega el calor. A las ${f} ya se camina lindo.`
          : `Todavía pega el calor. A las ${f} ya se camina lindo.`;
    return salida(frase, "calor");
  }

  const frio = despiertos.find((h) => (h.feels ?? 99) <= UMBRALES.frio);
  if (frio)
    return salida(`${cuando} a las ${horaDe(frio)} se siente como ${Math.round(frio.feels ?? 0)}°.`, "frio");

  const sol = despiertos.filter((h) => (h.uv ?? 0) >= UMBRALES.uvMuyAlto);
  if (sol.length)
    return salida(`${cuando} el sol pega fuerte hasta las ${horaDe(sol[sol.length - 1]) + 1}.`, "sol");

  const viento = horas.find((h) => (h.gust ?? 0) >= UMBRALES.rafagas);
  if (viento)
    return salida(`${cuando} a las ${horaDe(viento)} sopla fuerte: ráfagas de ${Math.round(viento.gust ?? 0)} km/h.`, "viento");

  const niebla = horas.slice(0, 6).find((h) => h.code === 45 || h.code === 48);
  if (niebla) return salida(`${cuando} hay niebla a las ${horaDe(niebla)}.`, "niebla");

  return salida(`${cuando} el clima viene tranquilo.`, "tranquilo");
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
