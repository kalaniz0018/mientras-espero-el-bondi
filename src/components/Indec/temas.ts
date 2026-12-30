import { mesYAnio, nombreMes, nombreRubro, porciento, type DatosIndec, type Precios } from "../../services/indec";
import { mayuscula, redondear } from "./calculos";
import { temasDeInformes } from "./informes";
import type { Dato, Punto, Tema, Tono } from "./tipos";
import { temaVida } from "./uca";

function notaDelMes(ahora: number, antes: { fecha: string; valor: number }): Pick<Dato, "tono" | "nota"> {
  const mes = nombreMes(antes.fecha);
  if (ahora < 0) return { tono: "mejor", nota: `▼ Los precios bajaron. En ${mes} fue ${porciento(antes.valor)}` };
  if (ahora === antes.valor) return { tono: "neutro", nota: `= Subieron lo mismo que en ${mes}` };
  return ahora < antes.valor
    ? { tono: "mejor", nota: `▼ Subieron menos que en ${mes}, que fue ${porciento(antes.valor)}` }
    : { tono: "peor", nota: `▲ Subieron más que en ${mes}, que fue ${porciento(antes.valor)}` };
}

export const tonoContra = (valor: number, promedio: number): Tono =>
  valor > promedio ? "peor" : valor < promedio ? "mejor" : "neutro";

const MESES_DEL_GRAFICO = 12;

/** Un punto por mes, calculado con los índices del INDEC. */
const serie = (indices: Precios["indices"], desde: number, base: (i: number) => number): Punto[] =>
  indices.slice(desde).map(([mes, indice], i) => ({
    fecha: nombreMes(mes).slice(0, 3),
    anio: mes.slice(0, 4),
    valor: redondear((indice / base(desde + i) - 1) * 100),
  }));

function temaPrecios(p: Precios): Tema {
  const mes = p.meses[p.meses.length - 1];
  const anterior = p.meses[p.meses.length - 2];
  const anio = Number(p.periodo.slice(0, 4));
  const { indices } = p;
  const inicio = Math.max(12, indices.length - MESES_DEL_GRAFICO);
  const diciembre = indices.findIndex(([m]) => m === `${anio - 1}-12`);
  const enElAnio = serie(indices, diciembre + 1, () => indices[diciembre][1]);
  const rubro = (r: Precios["rubros"][number], nota: string): Dato => ({
    nombre: nombreRubro(r),
    valor: porciento(r.valor),
    tono: tonoContra(r.valor, mes.valor),
    nota,
  });
  const primero = p.rubros[0];
  const alimentos = p.rubros.find((r) => r.codigo === "01");
  return {
    id: "precios",
    nombre: "Precios",
    periodo: mayuscula(mesYAnio(p.periodo)),
    cobertura: "Todo el país",
    fuente: "INDEC",
    datos: [
      {
        nombre: "Inflación del mes",
        valor: porciento(mes.valor),
        ...notaDelMes(mes.valor, anterior),
        grafico: { tipo: "curva", titulo: "Mes a mes, el último año", puntos: serie(indices, inicio, (i) => indices[i - 1][1]) },
      },
      {
        nombre: "En lo que va del año",
        valor: porciento(p.acumulado),
        tono: "neutro",
        nota: `Lo que costaba $ 100 en diciembre de ${anio - 1}, en ${nombreMes(p.periodo)} costaba $ ${Math.round(100 + p.acumulado)}`,
        // En enero hay un solo mes: no alcanza para una curva.
        grafico: enElAnio.length > 1 ? { tipo: "curva", titulo: `Cómo se fue sumando en ${anio}`, puntos: enElAnio } : undefined,
      },
      {
        nombre: "En 12 meses",
        valor: porciento(p.interanual),
        tono: "neutro",
        nota: `Contra ${mesYAnio(`${anio - 1}${p.periodo.slice(4)}`)}`,
        grafico: { tipo: "curva", titulo: "Cómo venía la inflación de 12 meses", puntos: serie(indices, inicio, (i) => indices[i - 12][1]) },
      },
      rubro(primero, "Lo que más subió en el mes"),
      ...(alimentos && alimentos !== primero ? [rubro(alimentos, "En el mes")] : []),
    ],
  };
}

/** Los botones de la card, en orden. */
export const TEMAS = [
  { id: "precios", nombre: "Precios" },
  { id: "sueldos", nombre: "Sueldos" },
  { id: "canasta", nombre: "Canasta" },
  { id: "trabajo", nombre: "Trabajo" },
  { id: "pobreza", nombre: "Pobreza" },
  { id: "vida", nombre: "Cómo vivimos" },
  { id: "economia", nombre: "Economía" },
];

export function armarTemas(datos: DatosIndec): Tema[] {
  const { sueldos, canasta, trabajo, pobreza, economia } = temasDeInformes(datos);
  return [temaPrecios(datos.precios), sueldos, canasta, trabajo, pobreza, temaVida, economia];
}
