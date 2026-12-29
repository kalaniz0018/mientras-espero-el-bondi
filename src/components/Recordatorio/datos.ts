import { diasEntre, sumarDias } from "./fechas";

export type Suelto = {
  id: string;
  texto: string;
  hora: string;
  fecha: string;
  hecho: boolean;
  hechoEn?: string;
  migrado?: string;
};

export type Horario = { id: string; hora: string };

export type Marca = { estado: "hecho" | "borrado"; en: string };

export type Serie = {
  id: string;
  texto: string;
  horarios: Horario[];
  desde: string;
  hasta: string;
  marcas: Record<string, Marca>;
  cambios: Record<string, { texto: string; hora: string }>;
};

export type Datos = { sueltos: Suelto[]; series: Serie[] };

export type Toma = {
  clave: string;
  id: string;
  texto: string;
  hora: string;
  fecha: string;
  hecho: boolean;
  repetida?: { horarioId: string; dia: number; total: number };
};

export type Alcance = "una" | "todas";

const KEY = "meeb:recordatorios";
const KEY_ANTERIOR = "meeb:parahoy";
const DIAS_GUARDADOS = 7;

export const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const esSuelto = (x: unknown): x is Suelto => {
  const s = x as Suelto;
  return (
    !!s &&
    typeof s.id === "string" &&
    typeof s.texto === "string" &&
    typeof s.hora === "string" &&
    typeof s.fecha === "string" &&
    typeof s.hecho === "boolean"
  );
};

const esSerie = (x: unknown): x is Serie => {
  const s = x as Serie;
  return (
    !!s &&
    typeof s.id === "string" &&
    typeof s.texto === "string" &&
    Array.isArray(s.horarios) &&
    typeof s.desde === "string" &&
    typeof s.hasta === "string" &&
    !!s.marcas &&
    !!s.cambios
  );
};

const leerJSON = (clave: string) => {
  try {
    return JSON.parse(localStorage.getItem(clave) ?? "null");
  } catch {
    return null;
  }
};

type ItemAnterior = { id: string; texto: string; hora: string; hecho: boolean; origen?: string };

const migrar = (hoy: string): Datos => {
  const anterior = leerJSON(KEY_ANTERIOR);
  if (!anterior || typeof anterior.fecha !== "string") return { sueltos: [], series: [] };
  const lista: ItemAnterior[] = [
    ...(Array.isArray(anterior.pendientes) ? anterior.pendientes : []),
    ...(Array.isArray(anterior.items) ? anterior.items : []),
  ];
  const sueltos = lista
    .map((i) => {
      const fecha = i?.origen ?? anterior.fecha;
      return {
        id: i?.id,
        texto: i?.texto,
        hora: i?.hora,
        fecha,
        hecho: i?.hecho,
        hechoEn: i?.hecho ? anterior.fecha : undefined,
        migrado: hoy,
      };
    })
    .filter(esSuelto);
  return { sueltos, series: [] };
};

export const limpiar = ({ sueltos, series }: Datos, hoy: string): Datos => {
  const limite = sumarDias(hoy, -DIAS_GUARDADOS);
  const reciente = (...fechas: (string | undefined)[]) => fechas.some((f) => !!f && f >= limite);
  return {
    sueltos: sueltos.filter((s) => reciente(s.fecha, s.hechoEn, s.migrado)),
    series: series
      .filter((s) => s.hasta >= limite)
      .map((s) => ({
        ...s,
        marcas: Object.fromEntries(Object.entries(s.marcas).filter(([c, m]) => reciente(c.slice(0, 10), m.en))),
        cambios: Object.fromEntries(Object.entries(s.cambios).filter(([c]) => reciente(c.slice(0, 10)))),
      })),
  };
};

export const leer = (hoy: string): Datos => {
  const s = leerJSON(KEY);
  if (s && Array.isArray(s.sueltos) && Array.isArray(s.series)) {
    return limpiar({ sueltos: s.sueltos.filter(esSuelto), series: s.series.filter(esSerie) }, hoy);
  }
  return limpiar(migrar(hoy), hoy);
};

export const escribir = (datos: Datos) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(datos));
  } catch {
    return;
  }
};

const claveDe = (fecha: string, horarioId: string) => `${fecha}|${horarioId}`;

const tomasDe = (serie: Serie, fecha: string): Toma[] => {
  if (fecha < serie.desde || fecha > serie.hasta) return [];
  return serie.horarios.flatMap((h) => {
    const clave = claveDe(fecha, h.id);
    const marca = serie.marcas[clave];
    if (marca?.estado === "borrado") return [];
    const cambio = serie.cambios[clave];
    return [
      {
        clave: `${serie.id}|${clave}`,
        id: serie.id,
        texto: cambio?.texto ?? serie.texto,
        hora: cambio?.hora ?? h.hora,
        fecha,
        hecho: marca?.estado === "hecho",
        repetida: {
          horarioId: h.id,
          dia: diasEntre(serie.desde, fecha) + 1,
          total: diasEntre(serie.desde, serie.hasta) + 1,
        },
      },
    ];
  });
};

const deSuelto = (s: Suelto): Toma => ({
  clave: s.id,
  id: s.id,
  texto: s.texto,
  hora: s.hora,
  fecha: s.fecha,
  hecho: s.hecho,
});

export const porHora = (a: Toma, b: Toma) =>
  (a.hora || "99:99").localeCompare(b.hora || "99:99");

export const armarVista = ({ sueltos, series }: Datos, hoy: string) => {
  const ayer = sumarDias(hoy, -1);
  const manana = sumarDias(hoy, 1);

  const hechos = [
    ...sueltos.filter((s) => s.hecho && s.hechoEn === hoy).map(deSuelto),
    ...series.flatMap((serie) =>
      Object.entries(serie.marcas)
        .filter(([, m]) => m.estado === "hecho" && m.en === hoy)
        .flatMap(([clave]) =>
          tomasDe(serie, clave.slice(0, 10)).filter((t) => t.clave === `${serie.id}|${clave}`),
        ),
    ),
  ].sort(porHora);

  const abiertos = sueltos.filter((s) => !s.hecho).map(deSuelto);
  const repetidas = (fecha: (s: Serie) => string) =>
    series.flatMap((s) => tomasDe(s, fecha(s))).filter((t) => !t.hecho);

  return {
    hoy: [...abiertos.filter((t) => t.fecha === hoy), ...repetidas(() => hoy)].sort(porHora),
    hechos,
    proximos: [
      ...abiertos.filter((t) => t.fecha > hoy),
      ...repetidas((s) => (s.desde > manana ? s.desde : manana)),
    ],
    atrasados: [...abiertos.filter((t) => t.fecha < hoy), ...repetidas(() => ayer)],
  };
};

const enSerie = (datos: Datos, id: string, fn: (s: Serie) => Serie): Datos => ({
  ...datos,
  series: datos.series.map((s) => (s.id === id ? fn(s) : s)),
});

const enSuelto = (datos: Datos, id: string, fn: (s: Suelto) => Suelto): Datos => ({
  ...datos,
  sueltos: datos.sueltos.map((s) => (s.id === id ? fn(s) : s)),
});

export const tildar = (datos: Datos, t: Toma, hecho: boolean, hoy: string): Datos => {
  if (!t.repetida) {
    return enSuelto(datos, t.id, (s) => ({ ...s, hecho, hechoEn: hecho ? hoy : undefined }));
  }
  const clave = claveDe(t.fecha, t.repetida.horarioId);
  return enSerie(datos, t.id, (s) => {
    const marcas = { ...s.marcas };
    if (hecho) marcas[clave] = { estado: "hecho", en: hoy };
    else delete marcas[clave];
    return { ...s, marcas };
  });
};

export const editar = (datos: Datos, t: Toma, texto: string, hora: string, alcance: Alcance): Datos => {
  if (!t.repetida) return enSuelto(datos, t.id, (s) => ({ ...s, texto, hora }));
  const { horarioId } = t.repetida;
  const clave = claveDe(t.fecha, horarioId);
  return enSerie(datos, t.id, (s) => {
    if (alcance === "una") return { ...s, cambios: { ...s.cambios, [clave]: { texto, hora } } };
    const cambios = { ...s.cambios };
    delete cambios[clave];
    return {
      ...s,
      texto,
      cambios,
      horarios: s.horarios.map((h) => (h.id === horarioId ? { ...h, hora } : h)),
    };
  });
};

export const borrar = (datos: Datos, t: Toma, alcance: Alcance, hoy: string): Datos => {
  if (!t.repetida) return { ...datos, sueltos: datos.sueltos.filter((s) => s.id !== t.id) };
  if (alcance === "todas") return { ...datos, series: datos.series.filter((s) => s.id !== t.id) };
  const clave = claveDe(t.fecha, t.repetida.horarioId);
  return enSerie(datos, t.id, (s) => ({
    ...s,
    marcas: { ...s.marcas, [clave]: { estado: "borrado", en: hoy } },
  }));
};
