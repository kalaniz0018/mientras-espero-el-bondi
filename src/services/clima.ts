import { getJson } from "../hooks/useCachedFetch";
import type { WeatherData } from "../components/Weather/WeatherTypes";

const LOCATION = {
  name: "Ciudad de Buenos Aires",
  lat: -34.6037,
  lon: -58.3816,
};

export const CLIMA_CACHE_KEY = "clima-caba@v3";
export const CLIMA_TTL_MS = 15 * 60_000;

type OpenMeteoResponse = {
  current: {
    temperature_2m: number;
    apparent_temperature: number;
    weather_code: number;
    wind_gusts_10m: number | null;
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
};

const URL =
  "https://api.open-meteo.com/v1/forecast" +
  `?latitude=${LOCATION.lat}&longitude=${LOCATION.lon}` +
  "&current=temperature_2m,apparent_temperature,weather_code,wind_gusts_10m,is_day" +
  "&hourly=temperature_2m,precipitation_probability,weather_code,uv_index,apparent_temperature,wind_gusts_10m" +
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

export async function fetchClima(signal: AbortSignal): Promise<WeatherData> {
  const r = await getJson<OpenMeteoResponse>(URL, signal);
  if (!r?.current || !r?.hourly?.time)
    throw new Error("Respuesta inesperada de Open-Meteo");

  return {
    location: LOCATION.name,
    temperature: r.current.temperature_2m,
    feelsLike: r.current.apparent_temperature,
    condition: describeWeatherCode(r.current.weather_code, r.current.is_day === 1),
    code: r.current.weather_code,
    isDay: r.current.is_day === 1,
    gust: r.current.wind_gusts_10m ?? undefined,
    hours: r.hourly.time.map((t, i) => ({
      t,
      temp: r.hourly.temperature_2m[i],
      pop: r.hourly.precipitation_probability[i] ?? undefined,
      code: r.hourly.weather_code?.[i] ?? undefined,
      uv: r.hourly.uv_index?.[i] ?? undefined,
      feels: r.hourly.apparent_temperature?.[i] ?? undefined,
      gust: r.hourly.wind_gusts_10m?.[i] ?? undefined,
    })),
  };
}
