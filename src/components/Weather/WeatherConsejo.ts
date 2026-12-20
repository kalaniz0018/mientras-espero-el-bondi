import type { HoraClima } from "./WeatherTypes";

export type ConsejoId =
  | "tormenta"
  | "lluviafuerte"
  | "lluviaposible"
  | "solfuerte"
  | "frio"
  | "cambiodia"
  | "calor"
  | "viento"
  | "tranquilo";

export type Consejo = {
  id: ConsejoId;
  frase: string;
  razon: string;
};

export const UMBRALES = {
  lluviaFuerte: 60,
  lluviaPosible: 30,
  uvMuyAlto: 8,
  uvExtremo: 11,
  frio: 8,
  calor: 32,
  cambio: 10,
  cambioNoche: 16,
  rafagas: 50,
  horaManiana: 20,
};

export const imagenConsejo = (id: ConsejoId) =>
  `${import.meta.env.BASE_URL}clima/${id}.webp`;

const ahoraEnArgentina = () => {
  const p = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const v = (tipo: string) => p.find((x) => x.type === tipo)?.value ?? "00";
  return {
    dia: `${v("year")}-${v("month")}-${v("day")}`,
    hora: Number(v("hour")),
  };
};

const sumarUnDia = (dia: string) => {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

const horaDe = (h: HoraClima) => Number(h.t.slice(11, 13));

const franja = (hora: number) => {
  if (hora < 6) return "de madrugada";
  if (hora < 12) return "a la mañana";
  if (hora < 15) return "al mediodía";
  if (hora < 19) return "a la tarde";
  return "a la noche";
};

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const elMayor = (horas: HoraClima[], campo: keyof Omit<HoraClima, "t">) =>
  horas.reduce<HoraClima | null>((mejor, h) => {
    const v = h[campo];
    if (typeof v !== "number") return mejor;
    const m = mejor ? mejor[campo] : null;
    return typeof m !== "number" || v > m ? h : mejor;
  }, null);

const elMenor = (horas: HoraClima[], campo: keyof Omit<HoraClima, "t">) =>
  horas.reduce<HoraClima | null>((mejor, h) => {
    const v = h[campo];
    if (typeof v !== "number") return mejor;
    const m = mejor ? mejor[campo] : null;
    return typeof m !== "number" || v < m ? h : mejor;
  }, null);

const tramo = (horas: HoraClima[], cumple: (h: HoraClima) => boolean) => {
  const inicio = horas.findIndex(cumple);
  if (inicio === -1) return null;
  let fin = inicio;
  while (fin + 1 < horas.length && cumple(horas[fin + 1])) fin++;
  return {
    desde: horaDe(horas[inicio]),
    hasta: horaDe(horas[fin]) + 1,
    horas: horas.slice(inicio, fin + 1),
  };
};

const elegir = (horas: HoraClima[], horaActual: number | null): Consejo => {
  const esAhora = (h: number) => horaActual !== null && h === horaActual;

  const tormenta = tramo(horas, (h) => (h.code ?? 0) >= 95);
  if (tormenta) {
    return {
      id: "tormenta",
      frase: esAhora(tormenta.desde)
        ? "Hay tormenta: si podés, quedate bajo techo."
        : `Se viene tormenta: si podés, volvé antes de las ${tormenta.desde}.`,
      razon: `Tormenta eléctrica desde las ${tormenta.desde} h`,
    };
  }

  const lluvia = tramo(horas, (h) => (h.pop ?? 0) >= UMBRALES.lluviaFuerte);
  if (lluvia) {
    const max = elMayor(lluvia.horas, "pop")?.pop ?? UMBRALES.lluviaFuerte;
    return {
      id: "lluviafuerte",
      frase: esAhora(lluvia.desde)
        ? "Se pone feo ahora: llevate el paraguas."
        : `A las ${lluvia.desde} se pone feo: llevate el paraguas.`,
      razon: `Lluvia ${Math.round(max)}% entre ${lluvia.desde} y ${lluvia.hasta} h`,
    };
  }

  const posible = elMayor(horas, "pop");
  if (posible && (posible.pop ?? 0) >= UMBRALES.lluviaPosible) {
    const h = horaDe(posible);
    return {
      id: "lluviaposible",
      frase: `Puede llover ${franja(h)}. Un paraguas chico no te viene mal.`,
      razon: `Lluvia ${Math.round(posible.pop ?? 0)}% a las ${h} h`,
    };
  }

  const sol = tramo(horas, (h) => (h.uv ?? 0) >= UMBRALES.uvMuyAlto);
  if (sol) {
    const max = elMayor(sol.horas, "uv")?.uv ?? UMBRALES.uvMuyAlto;
    return {
      id: "solfuerte",
      frase: `Sol fuerte de ${sol.desde} a ${sol.hasta}: protector, gorra y anteojos.`,
      razon: `Índice UV ${Math.round(max)}, ${max >= UMBRALES.uvExtremo ? "extremo" : "muy alto"}`,
    };
  }

  const despiertos = horas.filter((h) => horaDe(h) >= 7 && horaDe(h) <= 22);
  const frio = elMenor(despiertos, "feels");
  if (frio && (frio.feels ?? 99) <= UMBRALES.frio) {
    return {
      id: "frio",
      frase: "Hoy hace frío: abrigate bien antes de salir.",
      razon: `Sensación de ${Math.round(frio.feels ?? 0)}° a las ${horaDe(frio)} h`,
    };
  }

  const caliente = elMayor(despiertos, "feels");
  if (
    frio &&
    caliente &&
    horaDe(caliente) < horaDe(frio) &&
    (frio.feels ?? 99) <= UMBRALES.cambioNoche &&
    (caliente.feels ?? 0) - (frio.feels ?? 0) >= UMBRALES.cambio
  ) {
    return {
      id: "cambiodia",
      frase: `${mayuscula(franja(horaDe(caliente)))} sobra la campera, ${franja(horaDe(frio))} vas a querer una: llevala.`,
      razon: `De ${Math.round(caliente.feels ?? 0)}° a las ${horaDe(caliente)} h a ${Math.round(frio.feels ?? 0)}° a las ${horaDe(frio)} h`,
    };
  }

  if (caliente && (caliente.feels ?? 0) >= UMBRALES.calor) {
    return {
      id: "calor",
      frase: "Mucho calor: ropa liviana y agua encima.",
      razon: `Sensación de ${Math.round(caliente.feels ?? 0)}° a las ${horaDe(caliente)} h`,
    };
  }

  const viento = elMayor(horas, "gust");
  if (viento && (viento.gust ?? 0) >= UMBRALES.rafagas) {
    return {
      id: "viento",
      frase: "Viento fuerte: ojo con el paraguas y la gorra.",
      razon: `Ráfagas de ${Math.round(viento.gust ?? 0)} km/h a las ${horaDe(viento)} h`,
    };
  }

  return {
    id: "tranquilo",
    frase: "Día tranquilo: salí como quieras.",
    razon: "Sin lluvia, viento ni sol fuerte a la vista",
  };
};

const DIAS = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
];

const paraManiana = (c: Consejo, dia: string): Consejo => {
  const nombre = DIAS[new Date(`${dia}T12:00:00Z`).getUTCDay()];
  const frase = c.frase.startsWith("Hoy ")
    ? c.frase.replace("Hoy ", `${nombre} `)
    : `${nombre}, ${c.frase.charAt(0).toLowerCase()}${c.frase.slice(1)}`;
  return { ...c, frase };
};

export const consejoDelMomento = (horas?: HoraClima[]): Consejo | null => {
  if (!horas || horas.length === 0) return null;
  const { dia, hora } = ahoraEnArgentina();

  if (hora >= UMBRALES.horaManiana) {
    const maniana = sumarUnDia(dia);
    const deManiana = horas.filter(
      (h) => h.t.startsWith(maniana) && horaDe(h) >= 6,
    );
    if (deManiana.length === 0) return null;
    return paraManiana(elegir(deManiana, null), maniana);
  }

  const desdeAhora = `${dia}T${String(hora).padStart(2, "0")}`;
  const restoDeHoy = horas.filter(
    (h) => h.t.startsWith(dia) && h.t.slice(0, 13) >= desdeAhora,
  );
  if (restoDeHoy.length === 0) return null;
  return elegir(restoDeHoy, hora);
};

const DURO = "\u00a0";

export const sinCortes = (texto: string) =>
  texto
    .replace(/(\d)\s+(?=(h|km\/h|%|°)(?![\p{L}]))/gu, "$1" + DURO)
    .replace(/\b(las|a|de|y|entre|del|al|en)\s+(?=\d)/giu, "$1" + DURO)
    .replace(/\s+(\S+)\s*$/u, DURO + "$1");
