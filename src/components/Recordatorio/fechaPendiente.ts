const ZONA = "America/Argentina/Buenos_Aires";

const MESES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

export const hoyISO = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

const esISO = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

const ayerDe = (iso: string) => {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d - 1)).toISOString().slice(0, 10);
};

export const etiquetaFecha = (origen: string | undefined, hoy: string) => {
  if (!origen || !esISO(origen) || !esISO(hoy) || origen >= hoy) return null;
  if (origen === ayerDe(hoy)) return "Ayer";
  const [a, m, d] = origen.split("-").map(Number);
  const corta = `${d} ${MESES[m - 1]}`;
  return origen.slice(0, 4) === hoy.slice(0, 4) ? corta : `${corta} ${a}`;
};
