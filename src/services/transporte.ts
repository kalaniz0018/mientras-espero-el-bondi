export type Favorito =
  | { id: string; tipo: "subte"; linea: string }
  | { id: string; tipo: "tren"; linea: string }
  | {
      id: string;
      tipo: "colectivo";
      linea: string;
      ramal: string;
      parada: string;
    };

export type EstadoLinea =
  | { tipo: "normal" }
  | { tipo: "demora" }
  | { tipo: "cortado" }
  | { tipo: "llega"; minutos: number };

export type EstadoViaje = {
  aviso: string | null;
  porFavorito: Record<string, EstadoLinea>;
  actualizado: number;
};

export const MAX_FAVORITOS = 4;

export const nombreFavorito = (f: Favorito) =>
  f.tipo === "subte"
    ? `Línea ${f.linea}`
    : f.tipo === "colectivo"
      ? `Colectivo ${f.linea}`
      : `Tren ${f.linea}`;

export const SUBTES = [
  { linea: "A", fondo: "bg-sky-400", texto: "text-gray-900" },
  { linea: "B", fondo: "bg-red-600", texto: "text-white" },
  { linea: "C", fondo: "bg-blue-600", texto: "text-white" },
  { linea: "D", fondo: "bg-green-600", texto: "text-white" },
  { linea: "E", fondo: "bg-purple-600", texto: "text-white" },
  { linea: "H", fondo: "bg-yellow-400", texto: "text-gray-900" },
];

export const TRENES = [
  "Roca",
  "Mitre",
  "Sarmiento",
  "San Martín",
  "Belgrano Sur",
  "Tigre",
];

export const COLECTIVOS_FRECUENTES = ["60", "152", "29", "7", "39"];

type LineaColectivo = { ramales: string[]; paradas: string[] };

const COLECTIVOS_EJEMPLO: Record<string, LineaColectivo> = {
  "60": {
    ramales: ["Hacia Constitución", "Hacia Escobar", "Hacia Tigre"],
    paradas: ["Av. Cabildo y Juramento", "Av. Santa Fe y Callao", "Plaza Italia"],
  },
  "152": {
    ramales: ["Hacia La Boca", "Hacia Olivos"],
    paradas: ["Av. Santa Fe y Pueyrredón", "Av. Cabildo y Monroe", "Retiro"],
  },
  "29": {
    ramales: ["Hacia La Boca", "Hacia Olivos"],
    paradas: ["Av. Corrientes y Medrano", "Plaza Italia", "Av. Belgrano y Perú"],
  },
  "7": {
    ramales: ["Hacia Constitución", "Hacia Lugano"],
    paradas: ["Av. Directorio y Varela", "Constitución", "Av. Jujuy y Belgrano"],
  },
  "39": {
    ramales: ["Hacia Barracas", "Hacia Chacarita"],
    paradas: ["Av. Corrientes y Dorrego", "Plaza Italia", "Av. Montes de Oca"],
  },
};

export const buscarColectivo = async (
  linea: string,
): Promise<LineaColectivo | null> => {
  await esperar(150);
  return COLECTIVOS_EJEMPLO[linea.trim()] ?? null;
};

const esperar = (ms: number) =>
  new Promise<void>((resolver) => window.setTimeout(resolver, ms));

const modoProblemas = () => {
  try {
    return new URLSearchParams(window.location.search).get("viaje") === "problemas";
  } catch {
    return false;
  }
};

const minutosEjemplo = (f: Favorito) => {
  const semilla = [...(f.linea + f.id)].reduce((a, c) => a + c.charCodeAt(0), 0);
  const ciclo = Math.floor(Date.now() / 60_000);
  return 1 + ((semilla + ciclo) % 12);
};

export async function fetchEstadoViaje(
  favoritos: Favorito[],
): Promise<EstadoViaje> {
  await esperar(300);
  const problemas = modoProblemas();
  const porFavorito: Record<string, EstadoLinea> = {};
  for (const f of favoritos) {
    if (f.tipo === "colectivo") {
      porFavorito[f.id] = { tipo: "llega", minutos: minutosEjemplo(f) };
    } else if (problemas && f.tipo === "subte") {
      porFavorito[f.id] = { tipo: "demora" };
    } else if (problemas && f.tipo === "tren") {
      porFavorito[f.id] = { tipo: "cortado" };
    } else {
      porFavorito[f.id] = { tipo: "normal" };
    }
  }
  return {
    aviso: problemas ? "Paro de trenes desde las 12 h" : null,
    porFavorito,
    actualizado: Date.now(),
  };
}
