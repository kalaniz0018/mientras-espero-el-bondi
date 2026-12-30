// Arma los temas del INDEC (y las clases sociales del IDECBA) con los datos que trae scripts/informes.mjs. Todo se calcula: no hay números a mano.
import {
  mesYAnio,
  nombreMes,
  pesos,
  porciento,
  type DatosIndec,
  type Informes,
  type Precios,
  type Serie,
  type Valor,
} from "../../services/indec";
import { mayuscula, redondear, variaciones } from "./calculos";
import type { Curva, Dato, Punto, Signo, Tema, Tono } from "./tipos";
import { INDIGENCIA_UCA, POBREZA_UCA } from "./uca";

const INDEC = "INDEC";
const CIUDADES = "31 ciudades grandes";

const TRAMOS: Record<string, [corto: string, largo: string]> = {
  T1: ["ene-mar", "Enero a marzo"],
  T2: ["abr-jun", "Abril a junio"],
  T3: ["jul-sep", "Julio a septiembre"],
  T4: ["oct-dic", "Octubre a diciembre"],
  S1: ["ene-jun", "Enero a junio"],
  S2: ["jul-dic", "Julio a diciembre"],
};
const REGION: Record<string, string> = {
  Noreste: "el Noreste",
  Noroeste: "el Noroeste",
  Pampeana: "la Pampeana",
  Patagonia: "la Patagonia",
};

const nombrePeriodo = (periodo: string) => {
  const tramo = TRAMOS[periodo.slice(5)];
  return tramo ? `${tramo[1]} de ${periodo.slice(0, 4)}` : mayuscula(mesYAnio(periodo));
};
const punto = ([periodo, valor]: Serie[number]): Punto => ({
  fecha: TRAMOS[periodo.slice(5)]?.[0] ?? nombreMes(periodo).slice(0, 3),
  anio: periodo.slice(0, 4),
  valor,
});
const ultimo = (serie: Serie) => serie[serie.length - 1][1];

const curva = (titulo: string, serie: Serie, enPesos?: boolean): Curva => ({
  tipo: "curva",
  titulo,
  enPesos,
  puntos: serie.map(punto),
});

/** Un porcentaje de la gente, comparado con uno anterior. */
function deLaGente(
  nombre: string,
  serie: Serie,
  antes: { valor: number; cuando: string },
  personas: string,
  masEsMejor = false,
): Dato {
  const valor = ultimo(serie);
  const sube = valor > antes.valor;
  const igual = valor === antes.valor;
  return {
    nombre,
    valor: porciento(valor),
    tono: igual ? "neutro" : sube === masEsMejor ? "mejor" : "peor",
    nota: igual ? `= Igual que ${antes.cuando}` : `${sube ? "▲" : "▼"} ${mayuscula(antes.cuando)} era ${porciento(antes.valor)}`,
    cien: { cuantos: Math.round(valor), texto: personas },
    grafico: curva("Cómo venía", serie),
  };
}

const comparar = (nombre: string, titulo: string, filas: Valor[], promedio: number, nota: string): Dato => ({
  nombre,
  valor: porciento(filas[0].valor),
  tono: "peor",
  nota,
  grafico: { tipo: "barras", titulo, promedio: { valor: promedio, texto: "el promedio" }, filas },
});
const masAlta = (filas: Valor[]) => `La más alta es ${REGION[filas[0].nombre] ?? filas[0].nombre}`;

// --- Sueldos -------------------------------------------------------------

function temaSueldos(s: Informes["sueldos"], { indices }: Precios): Tema {
  const contra = (nombre: string, sueldos: Serie, mesesAtras: 1 | 12, aclaracion = ""): Dato => {
    const precios = new Map(variaciones(indices, mesesAtras));
    const puntos = sueldos.flatMap((dato) => {
      const deEseMes = precios.get(dato[0]);
      return deEseMes === undefined ? [] : [{ ...punto(dato), precios: deEseMes }];
    });
    const valor = ultimo(sueldos);
    const dePrecios = precios.get(s.periodo);
    const plazo = mesesAtras === 12 ? " en 12 meses" : "";
    const base = { nombre, valor: porciento(valor) };
    if (dePrecios === undefined) return { ...base, tono: "neutro", nota: `Aumento${plazo || " del mes"}` };
    const [tono, nota]: [Tono, string] =
      valor === dePrecios
        ? ["neutro", `= Igual que los precios${plazo}`]
        : [
            valor > dePrecios ? "mejor" : "peor",
            `${valor > dePrecios ? "▲ Más" : "▼ Menos"} que los precios, que ${dePrecios < 0 ? "bajaron" : "subieron"} ${porciento(Math.abs(dePrecios))}${plazo}`,
          ];
    return {
      ...base,
      tono,
      nota: nota + aclaracion,
      grafico: {
        tipo: "contra",
        titulo: mesesAtras === 1 ? "Quién subió más cada mes" : "Aumento en 12 meses: quién venía ganando",
        puntos,
      },
    };
  };
  return {
    id: "sueldos",
    nombre: "Sueldos",
    periodo: nombrePeriodo(s.periodo),
    cobertura: "Todo el país",
    fuente: INDEC,
    datos: [
      contra("Aumento del mes", s.mensual, 1),
      contra("En 12 meses", s.total, 12),
      contra("Privados en blanco", s.privados, 12),
      contra("Empleados públicos", s.publicos, 12),
      contra("Trabajo en negro", s.negro, 12, ". Este dato llega con 5 meses de atraso"),
    ],
  };
}

// --- Canasta -------------------------------------------------------------

function temaCanasta(c: Informes["canasta"], clases: Informes["clases"]): Tema {
  const costo = (nombre: string, titulo: string, serie: Serie): Dato => {
    const cambio = redondear((ultimo(serie) / serie[serie.length - 2][1] - 1) * 100);
    return {
      nombre,
      valor: pesos(ultimo(serie)),
      ...(cambio === 0
        ? { tono: "neutro", nota: "= Igual que el mes anterior" }
        : cambio > 0
          ? { tono: "peor", nota: `▲ Subió ${porciento(cambio)} en el mes` }
          : { tono: "mejor", nota: `▼ Bajó ${porciento(-cambio)} en el mes` }),
      grafico: curva(titulo, serie, true),
    };
  };
  const cadaMes = "Cuánto hacía falta cada mes";
  const deLaCiudad = {
    fuente: "IDECBA, Ciudad de Buenos Aires",
    periodo: nombrePeriodo(clases.periodo),
    cobertura: "Ciudad de Buenos Aires",
  };
  return {
    id: "canasta",
    nombre: "Canasta",
    periodo: nombrePeriodo(c.periodo),
    cobertura: "Gran Buenos Aires",
    fuente: INDEC,
    datos: [
      {
        ...costo("Lo mínimo para no ser pobre, una familia de 4", cadaMes, c.total),
        aclaracion: "Es el piso que calcula el INDEC, no lo que hace falta para vivir bien.",
      },
      costo("Solo la comida, una familia de 4", cadaMes, c.comida),
      {
        ...costo("Lo mínimo para no ser pobre, una familia de 3", cadaMes, c.de3),
        grafico: {
          tipo: "barras",
          titulo: "Según cuántos son en casa",
          enPesos: true,
          filas: [
            { nombre: "Familia de 3", valor: ultimo(c.de3) },
            { nombre: "Familia de 4", valor: ultimo(c.total) },
            { nombre: "Familia de 5", valor: c.de5 },
          ],
        },
      },
      {
        ...costo("Para ser clase media, una familia de 4", "El mínimo, cada mes", clases.media),
        ...deLaCiudad,
        aclaracion: `Con casa propia, sin contar alquiler. Llega hasta ${pesos(ultimo(clases.alta))}.`,
      },
      {
        ...costo("Para ser clase alta, una familia de 4", "El mínimo, cada mes", clases.alta),
        ...deLaCiudad,
        grafico: {
          tipo: "barras",
          titulo: "Desde cuánto se es de cada clase",
          enPesos: true,
          filas: [
            { nombre: "Clase media", valor: ultimo(clases.media) },
            { nombre: "Clase alta", valor: ultimo(clases.alta) },
          ],
        },
        aclaracion: "Con casa propia, sin contar alquiler. El IDECBA los llama “sectores acomodados”.",
      },
    ],
  };
}

// --- Trabajo -------------------------------------------------------------

function temaTrabajo(t: Informes["trabajo"]): Tema {
  // La serie trae cinco trimestres: el primero es el de un año antes.
  const unAnioAntes = (serie: Serie) => ({ valor: serie[0][1], cuando: "un año antes" });
  const sinTrabajo = "De cada 100 que trabajan o buscan, cuántas personas no encuentran";
  const promedio = ultimo(t.desocupacion);
  const peorEdad = t.porEdad[0].nombre;
  return {
    id: "trabajo",
    nombre: "Trabajo",
    periodo: nombrePeriodo(t.periodo),
    cobertura: CIUDADES,
    fuente: INDEC,
    datos: [
      deLaGente("Busca trabajo y no encuentra", t.desocupacion, unAnioAntes(t.desocupacion), "personas que trabajan o buscan trabajo"),
      deLaGente("Tiene trabajo", t.empleo, unAnioAntes(t.empleo), "personas de todas las edades", true),
      deLaGente("Trabaja en la informalidad", t.informalidad, unAnioAntes(t.informalidad), "personas que trabajan"),
      comparar(
        "Desocupación por edad",
        sinTrabajo,
        t.porEdad,
        promedio,
        `${peorEdad.startsWith("Mujeres") ? "Las más afectadas son las" : "Los más afectados son los"} ${peorEdad.toLowerCase()}`,
      ),
      comparar("Desocupación por región", sinTrabajo, t.porRegion, promedio, masAlta(t.porRegion)),
    ],
  };
}

// --- Pobreza -------------------------------------------------------------

function temaPobreza(p: Informes["pobreza"]): Tema {
  const semestreAnterior = (serie: Serie) => ({ valor: serie[serie.length - 2][1], cuando: "el semestre anterior" });
  const promedio = ultimo(p.pobreza);
  return {
    id: "pobreza",
    nombre: "Pobreza",
    periodo: nombrePeriodo(p.periodo),
    cobertura: CIUDADES,
    fuente: INDEC,
    datos: [
      deLaGente("Personas pobres, según el INDEC", p.pobreza, semestreAnterior(p.pobreza), "personas"),
      POBREZA_UCA,
      deLaGente("No llega a la comida, según el INDEC", p.indigencia, semestreAnterior(p.indigencia), "personas"),
      INDIGENCIA_UCA,
      comparar(
        "Pobreza por edad",
        "De cada 100 personas de esa edad, cuántas son pobres",
        p.porEdad,
        promedio,
        `La edad más afectada: ${p.porEdad[0].nombre.toLowerCase()}`,
      ),
      comparar("Pobreza por región", "De cada 100 personas de esa región, cuántas son pobres", p.porRegion, promedio, masAlta(p.porRegion)),
    ],
  };
}

// --- Economía ------------------------------------------------------------

function temaEconomia(a: Informes["actividad"], s: Informes["supermercados"]): Tema {
  const contraUnAnioAntes = (nombre: string, serie: Serie, periodo: string, aclaracion = ""): Dato => {
    const valor = ultimo(serie);
    const antes = mesYAnio(`${Number(periodo.slice(0, 4)) - 1}${periodo.slice(4)}`);
    const grafico: Signo = { tipo: "signo", titulo: "Cada mes, contra el mismo mes del año anterior", puntos: serie.map(punto) };
    const [tono, comparado]: [Tono, string] =
      valor === 0 ? ["neutro", "= Igual"] : valor > 0 ? ["mejor", "▲ Más"] : ["peor", "▼ Menos"];
    return {
      nombre,
      valor: porciento(valor),
      tono,
      nota: `${comparado} que en ${antes}${aclaracion}`,
      periodo: nombrePeriodo(periodo),
      grafico,
    };
  };
  return {
    id: "economia",
    nombre: "Economía",
    periodo: nombrePeriodo(a.periodo),
    cobertura: "Todo el país",
    fuente: INDEC,
    datos: [
      contraUnAnioAntes("Actividad del país", a.actividad, a.periodo),
      contraUnAnioAntes("Ventas en supermercados", s.ventas, s.periodo, ", sin contar la inflación"),
    ],
  };
}

export const temasDeInformes = ({ precios, informes }: DatosIndec) => ({
  sueldos: temaSueldos(informes.sueldos, precios),
  canasta: temaCanasta(informes.canasta, informes.clases),
  trabajo: temaTrabajo(informes.trabajo),
  pobreza: temaPobreza(informes.pobreza),
  economia: temaEconomia(informes.actividad, informes.supermercados),
});
