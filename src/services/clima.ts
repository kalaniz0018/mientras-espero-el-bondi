// src/services/clima.ts
// Clima de Buenos Aires desde Open-Meteo (https://open-meteo.com), pública y sin clave.
// Devuelve el mismo formato "crudo" que usaban los mocks, así el widget no cambia.
import { getJson } from "../hooks/useCachedFetch";
import type {
  RawWeatherData,
  Daypart,
} from "../components/Weather/WeatherTypes";

const LOCATION = {
  name: "Ciudad de Buenos Aires",
  lat: -34.6037,
  lon: -58.3816,
};

export const CLIMA_CACHE_KEY = "clima-caba@v2";
export const CLIMA_TTL_MS = 15 * 60_000;

type OpenMeteoResponse = {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    weather_code: number;
    wind_speed_10m: number;
    is_day: number;
  };
  hourly: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability: (number | null)[];
    weather_code: (number | null)[];
    uv_index: (number | null)[];
    apparent_temperature: (number | null)[];
    wind_gusts_10m: (number | null)[];
  };
  daily: {
    uv_index_max: (number | null)[];
    precipitation_probability_max: (number | null)[];
  };
};

const URL =
  "https://api.open-meteo.com/v1/forecast" +
  `?latitude=${LOCATION.lat}&longitude=${LOCATION.lon}` +
  "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,is_day" +
  "&hourly=temperature_2m,precipitation_probability,weather_code,uv_index,apparent_temperature,wind_gusts_10m" +
  "&daily=uv_index_max,precipitation_probability_max" +
  "&timezone=America%2FArgentina%2FBuenos_Aires&forecast_days=2&wind_speed_unit=kmh";

export function describeWeatherCode(code: number, isDay = true): string {
  if (code === 0) return isDay ? "Soleado" : "Despejado";
  if (code === 1 || code === 2) return "Parcialmente nublado";
  if (code === 3) return "Nublado";
  if (code === 45 || code === 48) return "Niebla";
  if (code >= 51 && code <= 57) return "Llovizna";
  if (code >= 61 && code <= 67) return "Lluvia";
  if (code >= 71 && code <= 77) return "Nieve";
  if (code >= 80 && code <= 82) return "Chaparrones de lluvia";
  if (code === 85 || code === 86) return "Nieve";
  if (code >= 95) return "Tormenta";
  return "—";
}

const DAYPARTS: Array<{ period: Daypart; from: number; to: number }> = [
  { period: "mañana", from: 6, to: 12 },
  { period: "tarde", from: 12, to: 19 },
  { period: "noche", from: 19, to: 24 },
];

export async function fetchClima(signal: AbortSignal): Promise<RawWeatherData> {
  const r = await getJson<OpenMeteoResponse>(URL, signal);
  if (!r?.current || !r?.hourly?.time)
    throw new Error("Respuesta inesperada de Open-Meteo");

  const hoy = r.hourly.time[0]?.slice(0, 10);
  const forecast = DAYPARTS.map(({ period, from, to }) => {
    const idx = r.hourly.time
      .map((t, i) => ({ d: t.slice(0, 10), h: Number(t.slice(11, 13)), i }))
      .filter(({ d, h }) => d === hoy && h >= from && h < to)
      .map(({ i }) => i);
    if (idx.length === 0) return null;
    const temps = idx.map((i) => r.hourly.temperature_2m[i]);
    const pops = idx
      .map((i) => r.hourly.precipitation_probability[i])
      .filter((p): p is number => typeof p === "number");
    return {
      period,
      min: Math.min(...temps),
      max: Math.max(...temps),
      pop: pops.length ? Math.max(...pops) : undefined,
    };
  }).filter(Boolean);

  return {
    location: LOCATION.name,
    temperature: r.current.temperature_2m,
    feelsLike: r.current.apparent_temperature,
    condition: describeWeatherCode(
      r.current.weather_code,
      r.current.is_day === 1,
    ),
    precipitationProb: r.daily?.precipitation_probability_max?.[0] ?? undefined,
    windKmh: r.current.wind_speed_10m,
    uvIndex: r.daily?.uv_index_max?.[0] ?? undefined,
    humidity: r.current.relative_humidity_2m,
    forecast,
    hours: r.hourly.time.map((t, i) => ({
      t,
      pop: r.hourly.precipitation_probability[i] ?? undefined,
      code: r.hourly.weather_code?.[i] ?? undefined,
      uv: r.hourly.uv_index?.[i] ?? undefined,
      feels: r.hourly.apparent_temperature?.[i] ?? undefined,
      gust: r.hourly.wind_gusts_10m?.[i] ?? undefined,
    })),
  };
}
