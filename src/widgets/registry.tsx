// src/widgets/registry.ts
import { Weather } from "../components/Weather/Weather";
import { News } from "../components/News/News";
import { ParaVer } from "../components/ParaVer/ParaVer";
import { NextFeriado } from "../components/NextFeriado/NextFeriado";
import { Dolar } from "../components/Dolar/Dolar";
import { Inflacion } from "../components/Inflacion/Inflacion";
import { Descuentos } from "../components/Descuentos/Descuentos";
import { Efemerides } from "../components/Efemerides/Efemerides";
import { Deportes } from "../components/Deportes/Deportes";
/* import { Horoscopo } from "../components/Horoscopo/Horoscopo"; */
import { Recordatorio } from "../components/Recordatorio/Recordatorio";
/* import { MiViaje } from "../components/MiViaje/MiViaje"; */

// Tipos
export type WidgetId =
  | "clima"
  | "dolar"
  | "inflacion"
  | "news"
  | "paraver"
  | "feriado"
  | "descuentos"
  | "efemerides"
  | "deportes"
  /* | "horoscopo" */
  | "recordatorio";
/*  | "miviaje"; */

export type WidgetDef = {
  id: WidgetId;
  label: string;
  component: React.FC<{ className?: string }>;
  defaults?: { visible: boolean };
};

export const WIDGETS: WidgetDef[] = [
  /*  { id: "miviaje", label: "Mi viaje", component: MiViaje }, */
  { id: "dolar", label: "Cotización del Dólar", component: Dolar },
  { id: "inflacion", label: "Inflación", component: Inflacion },
  { id: "feriado", label: "Próximo Feriado", component: NextFeriado },
  /*  { id: "horoscopo", label: "Horóscopo", component: Horoscopo }, */
  { id: "clima", label: "Clima", component: Weather },
  { id: "news", label: "Noticias", component: News },
  { id: "paraver", label: "Para ver (streaming)", component: ParaVer },
  { id: "descuentos", label: "Descuentos", component: Descuentos },
  { id: "deportes", label: "Deportes", component: Deportes },
  { id: "recordatorio", label: "Recordatorios", component: Recordatorio },
  { id: "efemerides", label: "Efemérides", component: Efemerides },
];
