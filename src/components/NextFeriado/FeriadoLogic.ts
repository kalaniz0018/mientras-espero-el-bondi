import { addOneYear, atMidnight, daysBetween, parseLocalDate } from "./FeriadoDate";

export type RawFeriado = { name: string; startDate: string; endDate?: string };
export type NormalizedFeriado = { name: string; start: Date; end: Date };

export const FIN_DE_ANIO = "Fin de año";

export const normalizeFeriados = (items: RawFeriado[]): NormalizedFeriado[] =>
  items
    .map((f) => {
      const start = atMidnight(parseLocalDate(f.startDate));
      const end = atMidnight(parseLocalDate(f.endDate ?? f.startDate));
      return { name: f.name, start, end };
    })
    .sort((a, b) => a.start.getTime() - b.start.getTime());

export const rollToNextYear = (items: NormalizedFeriado[]): NormalizedFeriado[] =>
  items
    .map((f) => ({ ...f, start: addOneYear(f.start), end: addOneYear(f.end) }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

export const sumarFinDeAnio = (items: RawFeriado[], year: number): RawFeriado[] => {
  const extras = [year, year + 1]
    .map((y) => `${y}-12-31`)
    .filter((iso) => !items.some((f) => f.startDate <= iso && iso <= (f.endDate ?? f.startDate)))
    .map((iso) => ({ name: FIN_DE_ANIO, startDate: iso }));
  return [...items, ...extras];
};

export type NextFeriadoResult = {
  next: NormalizedFeriado;
  isOngoing: boolean;
  daysToStart: number;
  durationDays: number;
};

export const getNextFeriadoData = (
  raw: RawFeriado[],
  today: Date
): NextFeriadoResult | null => {
  const hoy = atMidnight(today).getTime();
  const normalized = normalizeFeriados(raw);
  const next =
    normalized.find((f) => f.end.getTime() >= hoy) ??
    rollToNextYear(normalized).find((f) => f.end.getTime() >= hoy);
  if (!next) return null;

  const isOngoing = hoy >= next.start.getTime();

  return {
    next,
    isOngoing,
    daysToStart: isOngoing ? 0 : daysBetween(today, next.start),
    durationDays: daysBetween(next.start, next.end) + 1,
  };
};
