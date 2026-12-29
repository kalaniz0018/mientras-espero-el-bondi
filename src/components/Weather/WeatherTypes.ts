export type HoraClima = {
  t: string;
  temp: number;
  pop?: number;
  code?: number;
  uv?: number;
  feels?: number;
  gust?: number;
};

export type WeatherData = {
  location: string;
  temperature: number;
  feelsLike?: number;
  condition: string;
  code: number;
  isDay: boolean;
  gust?: number;
  hours: HoraClima[];
};
