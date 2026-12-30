// Datos de la UCA: salen una vez por año, en la primera semana de diciembre, y se cargan a mano.
// Al salir el informe nuevo: cambiar ULTIMO_ANIO, los valores y las notas, y sumar un número a cada curva.
//
// Observatorio de la Deuda Social Argentina, 2/12/2026:
//   wadmin.uca.edu.ar/public/ckeditor/Prensa/Informes/2026-12-Prensa-ODSA-Informe-Pasado-Sin-Futuro.pdf
import type { Dato, Punto, Tema } from "./tipos";

const ULTIMO_ANIO = 2026;

/** Un valor por año; el último es el de ULTIMO_ANIO. */
const porAnio = (valores: number[]): Punto[] =>
  valores.map((valor, i) => ({ fecha: String(ULTIMO_ANIO - valores.length + 1 + i), valor }));

const deLaUca = {
  fuente: "UCA, Observatorio de la Deuda Social",
  periodo: `Año ${ULTIMO_ANIO}`,
  cobertura: "Ciudades de más de 80.000 habitantes",
};

export const POBREZA_UCA: Dato = {
  ...deLaUca,
  nombre: "Personas pobres, según la UCA",
  valor: "43,4%",
  tono: "peor",
  nota: "▲ Un año antes era 36,3%. La UCA hace su propia encuesta",
  cien: { cuantos: 43, texto: "personas" },
  grafico: {
    tipo: "curva",
    titulo: "Cómo venía, año por año",
    puntos: porAnio([28.2, 33.6, 39.9, 44.7, 42.4, 43.1, 44.7, 45.0, 36.3, 43.4]),
  },
};

export const INDIGENCIA_UCA: Dato = {
  ...deLaUca,
  nombre: "No llega a la comida, según la UCA",
  valor: "9,8%",
  tono: "peor",
  nota: "▲ Un año antes era 6,8%",
  cien: { cuantos: 10, texto: "personas" },
  grafico: {
    tipo: "curva",
    titulo: "Cómo venía, año por año",
    puntos: porAnio([5.7, 6.1, 8.4, 9.9, 9.0, 8.1, 9.6, 11.2, 6.8, 9.8]),
  },
};

export const temaVida: Tema = {
  id: "vida",
  nombre: "Cómo vivimos",
  ...deLaUca,
  datos: [
    {
      nombre: "No les alcanza la plata",
      valor: "46,7%",
      tono: "peor",
      nota: "▲ Un año antes era 43,0%",
      cien: { cuantos: 47, texto: "hogares" },
      grafico: {
        tipo: "barras",
        titulo: "Hogares que dicen que los ingresos no les alcanzan",
        filas: [
          { nombre: "2017", valor: 43.4 },
          { nombre: "2019", valor: 50.5 },
          { nombre: "2025", valor: 43.0 },
          { nombre: "2026", valor: 46.7 },
        ],
      },
    },
    {
      nombre: "Recortaron la comida",
      valor: "21,1%",
      tono: "peor",
      nota: "▲ Un año antes era 18,7%. Comieron menos o pasaron hambre por falta de plata",
      cien: { cuantos: 21, texto: "hogares" },
      grafico: {
        tipo: "curva",
        titulo: "Cómo venía, año por año",
        puntos: porAnio([13.1, 16.5, 18.8, 22.1, 19.6, 18.6, 20.6, 24.3, 18.7, 21.1]),
      },
    },
    {
      nombre: "Sin médico o sin remedios",
      valor: "35,9%",
      tono: "peor",
      nota: "▲ Un año antes era 33,2%. No pudieron pagarlos",
      cien: { cuantos: 36, texto: "hogares" },
      grafico: {
        tipo: "curva",
        titulo: "Cómo venía, año por año",
        enteros: true,
        puntos: porAnio([29, 29, 34, 33, 33, 31, 33, 38, 33, 36]),
      },
    },
    {
      nombre: "Les faltan 3 o más cosas básicas",
      valor: "33,5%",
      tono: "peor",
      nota: "▲ Un año antes era 30,7%. Se miran comida, salud, vivienda, servicios, educación y trabajo",
      cien: { cuantos: 34, texto: "personas" },
      grafico: {
        tipo: "barras",
        titulo: "Cuántas cosas básicas les faltan",
        filas: [
          { nombre: "Al menos una", valor: 69.5 },
          { nombre: "Dos o más", valor: 51.9 },
          { nombre: "Tres o más", valor: 33.5 },
        ],
      },
    },
    {
      nombre: "Son pobres y además les faltan cosas básicas",
      valor: "38,3%",
      tono: "peor",
      nota: "▲ Un año antes era 33,8%",
      cien: { cuantos: 38, texto: "personas" },
      grafico: {
        tipo: "barras",
        titulo: "Comparado con el año anterior",
        filas: [
          { nombre: "2025", valor: 33.8 },
          { nombre: "2026", valor: 38.3 },
        ],
      },
    },
  ],
};
