const ZONA = "America/Argentina/Buenos_Aires";
const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

const formatoDia = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const formatoHora = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONA,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export const diaDe = (ms: number) => formatoDia.format(ms);

export const minutosDe = (hora: string) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};

export const minutosAhora = (ms: number) => minutosDe(formatoHora.format(ms));

const aUTC = (iso: string) => {
  const [a, m, d] = iso.split("-").map(Number);
  return Date.UTC(a, m - 1, d);
};

export const sumarDias = (iso: string, n: number) =>
  new Date(aUTC(iso) + n * 86_400_000).toISOString().slice(0, 10);

export const diasEntre = (desde: string, hasta: string) =>
  Math.round((aUTC(hasta) - aUTC(desde)) / 86_400_000);

export const fechaCorta = (iso: string) => {
  const [, m, d] = iso.split("-").map(Number);
  return `${d} ${MESES[m - 1]}`;
};

export const tituloDia = (iso: string, hoy: string) => {
  if (iso === sumarDias(hoy, -1)) return "Ayer";
  if (iso === sumarDias(hoy, 1)) return "Mañana";
  return `${DIAS[new Date(aUTC(iso)).getUTCDay()]} ${fechaCorta(iso)}`;
};
