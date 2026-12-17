import type React from "react";
import { IconoAcerca, IconoConfig, IconoContacto, type IconoProps } from "./Iconos";

export type Panel = "config" | "about" | "contacto";

export const SECCIONES: { id: Panel; titulo: string; corto: string; Icono: React.FC<IconoProps> }[] = [
  { id: "config", titulo: "Configuración", corto: "Config", Icono: IconoConfig },
  { id: "about", titulo: "Acerca de", corto: "Acerca de", Icono: IconoAcerca },
  { id: "contacto", titulo: "Contacto", corto: "Contacto", Icono: IconoContacto },
];