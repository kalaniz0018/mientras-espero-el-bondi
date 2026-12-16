export type Daypart = "mañana" | "tarde" | "noche";

export type HoraClima = {
  t: string;
  pop?: number;
  code?: number;
  uv?: number;
  feels?: number;
  gust?: number;
};

export type WeatherForecastItem = {
  period: Daypart;
  min: number;
  max: number;
  pop?: number;
};

export type WeatherData = {
  location: string;
  temperature: number;
  feelsLike?: number;
  condition: string;
  precipitationProb?: number;
  windKmh?: number;
  uvIndex?: number;
  humidity?: number;
  forecast?: WeatherForecastItem[];
  hours?: HoraClima[];
};

export type RawWeatherData = Record<string, unknown>;
