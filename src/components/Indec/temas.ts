// Los temas de la card. Precios se actualiza solo (services/indec.ts).
// Los demás se cargan a mano, con el último informe del INDEC: al salir uno nuevo, se cambian acá.
import {
  mesYAnio,
  nombreMes,
  nombreRubro,
  porciento,
  type Precios,
} from "../../services/indec";

/** Para el bolsillo de la gente: verde es mejor, rojo es peor. */
export type Tono = "mejor" | "peor" | "neutro";
export type Dato = { nombre: string; valor: string; tono: Tono; nota: string };
export type Tema = { id: string; nombre: string; periodo: string; cobertura: string; datos: Dato[] };

export const TONO: Record<Tono, string> = {
  mejor: "bg-emerald-400/20 text-emerald-300 claro:bg-[#4ade80] claro:text-black",
  peor: "bg-red-400/20 text-red-300 claro:bg-[#ff7b7b] claro:text-black",
  neutro: "bg-gray-700 text-gray-100",
};

const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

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

export function temaPrecios(p: Precios): Tema {
  const mes = p.meses[p.meses.length - 1];
  const anterior = p.meses[p.meses.length - 2];
  const anio = Number(p.periodo.slice(0, 4));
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
    periodo: mayuscula(nombreMes(p.periodo)),
    cobertura: "Todo el país",
    datos: [
      { nombre: "Inflación del mes", valor: porciento(mes.valor), ...notaDelMes(mes.valor, anterior) },
      { nombre: "En lo que va del año", valor: porciento(p.acumulado), tono: "neutro", nota: `Desde diciembre de ${anio - 1}` },
      {
        nombre: "En 12 meses",
        valor: porciento(p.interanual),
        tono: "neutro",
        nota: `Contra ${mesYAnio(`${anio - 1}${p.periodo.slice(4)}`)}`,
      },
      rubro(primero, "Lo que más subió en el mes"),
      ...(alimentos && alimentos !== primero ? [rubro(alimentos, "En el mes")] : []),
    ],
  };
}

export const TEMAS_FIJOS: Tema[] = [
  {
    id: "sueldos",
    nombre: "Sueldos",
    periodo: "Octubre",
    cobertura: "Todo el país",
    datos: [
      { nombre: "Aumento del mes", valor: "1,6%", tono: "peor", nota: "▼ Menos que los precios, que subieron 2,2%" },
      { nombre: "En 12 meses", valor: "33,1%", tono: "neutro", nota: "= Igual que los precios" },
      { nombre: "Privados en blanco", valor: "31,2%", tono: "peor", nota: "▼ Menos que los precios, en 12 meses" },
      { nombre: "Empleados públicos", valor: "31,4%", tono: "peor", nota: "▼ Menos que los precios, en 12 meses" },
      {
        nombre: "Trabajo en negro",
        valor: "39,6%",
        tono: "mejor",
        nota: "▲ Más que los precios, en 12 meses. Este dato llega con 5 meses de atraso",
      },
    ],
  },
  {
    id: "canasta",
    nombre: "Canasta",
    periodo: "Noviembre",
    cobertura: "Gran Buenos Aires",
    datos: [
      { nombre: "Para no ser pobre, una familia de 4", valor: "$ 1.697.128", tono: "peor", nota: "▲ Subió 0,4% en el mes" },
      { nombre: "Solo la comida, una familia de 4", valor: "$ 757.647", tono: "mejor", nota: "▼ Bajó 0,5% en el mes" },
      { nombre: "Para no ser pobre, un adulto", valor: "$ 549.233", tono: "peor", nota: "▲ Subió 0,4% en el mes" },
    ],
  },
  {
    id: "trabajo",
    nombre: "Trabajo",
    periodo: "Julio a septiembre",
    cobertura: "31 ciudades grandes",
    datos: [
      { nombre: "Busca trabajo y no encuentra", valor: "8,3%", tono: "peor", nota: "▲ Un año antes era 6,6%" },
      { nombre: "Tiene trabajo", valor: "44,6%", tono: "peor", nota: "▼ Un año antes era 45,4% de la población" },
      { nombre: "Trabaja en la informalidad", valor: "44,1%", tono: "peor", nota: "▲ Un año antes era 43,3% de los ocupados" },
    ],
  },
  {
    id: "pobreza",
    nombre: "Pobreza",
    periodo: "Primer semestre",
    cobertura: "31 ciudades grandes",
    datos: [
      { nombre: "Personas pobres", valor: "32,3%", tono: "peor", nota: "▲ El semestre anterior era 28,2%" },
      { nombre: "No llega a cubrir la comida", valor: "7,5%", tono: "peor", nota: "▲ El semestre anterior era 6,3%" },
    ],
  },
  {
    id: "economia",
    nombre: "Economía",
    periodo: "Octubre",
    cobertura: "Todo el país",
    datos: [
      { nombre: "Actividad del país", valor: "−1,8%", tono: "peor", nota: "▼ Contra octubre de 2025" },
      {
        nombre: "Ventas en supermercados",
        valor: "−2,2%",
        tono: "peor",
        nota: "▼ Contra octubre de 2025, sin contar la inflación",
      },
    ],
  },
];
