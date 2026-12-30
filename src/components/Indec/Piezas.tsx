// Pantallas del "Ver más" de Datos del INDEC.
import React, { useState } from "react";
import { mesYAnio, nombreRubro, pesos, porciento, type Precios, type Valor } from "../../services/indec";
import { DeCadaCien, VerGrafico } from "./Graficos";
import { tonoContra } from "./temas";
import { TONO, type Dato, type Tono } from "./tipos";

const Titulo: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h2 className="mb-3 text-pretty text-2xl font-bold leading-snug">{children}</h2>
);

export const PantallaDato: React.FC<{ dato: Dato; pie: string }> = ({ dato, pie }) => (
  <>
    <h2 className="text-pretty text-xl font-bold leading-snug">{dato.nombre}</h2>
    <p
      className={`mt-1 whitespace-nowrap font-extrabold leading-tight tabular-nums ${dato.valor.length > 7 ? "text-[min(2.75rem,12vw)]" : "text-[min(3.5rem,16vw)]"}`}
    >
      {dato.valor}
    </p>
    <p className={`mt-1 text-pretty rounded-xl px-3.5 py-2 text-base font-semibold leading-snug ${TONO[dato.tono]}`}>
      {dato.nota}
    </p>
    {dato.cien && <DeCadaCien {...dato.cien} tono={dato.tono} />}
    {dato.grafico && <VerGrafico grafico={dato.grafico} tono={dato.tono} />}
    {dato.aclaracion && <p className="mt-2 text-pretty text-base font-semibold leading-snug">{dato.aclaracion}</p>}
    <p className="mt-2 text-sm text-gray-300">{pie}</p>
  </>
);

const Ranking: React.FC<{ filas: Valor[]; promedio: number; alto: string }> = ({ filas, promedio, alto }) => {
  const maximo = Math.max(...filas.map((f) => f.valor), 0.1);
  const corte = filas.findIndex((f) => f.valor <= promedio);
  return (
    <ul className="space-y-0.5">
      {filas.map((f, i) => (
        <React.Fragment key={f.nombre}>
          {i === corte && (
            <li className="flex items-center gap-2 py-0.5 text-sm font-semibold before:flex-1 before:border-t-2 before:border-dashed before:border-gray-500 after:flex-1 after:border-t-2 after:border-dashed after:border-gray-500">
              Promedio del país {porciento(promedio)}
            </li>
          )}
          <li className={`relative flex items-center justify-between overflow-hidden rounded-lg px-2.5 text-base ${alto}`}>
            <span
              aria-hidden
              className={`absolute inset-y-0 left-0 rounded-lg ${TONO[f.valor > promedio ? "peor" : "mejor"]}`}
              style={{ width: `${Math.max(4, (f.valor / maximo) * 100)}%` }}
            />
            <span className="relative truncate">{f.nombre}</span>
            <span className="relative pl-2 font-bold tabular-nums">{porciento(f.valor)}</span>
          </li>
        </React.Fragment>
      ))}
    </ul>
  );
};

const promedioDe = (p: Precios) => p.meses[p.meses.length - 1].valor;

export const Rubros: React.FC<{ precios: Precios }> = ({ precios }) => (
  <>
    <Titulo>Qué subió más y qué subió menos</Titulo>
    <Ranking
      filas={precios.rubros.map((r) => ({ nombre: nombreRubro(r), valor: r.valor }))}
      promedio={promedioDe(precios)}
      alto="h-8"
    />
  </>
);

export const Regiones: React.FC<{ precios: Precios }> = ({ precios }) => (
  <>
    <Titulo>Cómo fue en cada región</Titulo>
    <Ranking filas={precios.regiones} promedio={promedioDe(precios)} alto="h-12" />
  </>
);

const Lista: React.FC<{ titulo: string; tono: Tono; filas: Valor[] }> = ({ titulo, tono, filas }) =>
  filas.length === 0 ? null : (
    <div className={`mt-3 rounded-2xl px-4 py-3 ${TONO[tono]}`}>
      <h3 className="text-base font-semibold">{titulo}</h3>
      <ul>
        {filas.map((f) => (
          <li key={f.nombre} className="flex justify-between gap-3 py-1 text-xl font-bold">
            <span>{f.nombre}</span>
            <span className="whitespace-nowrap tabular-nums">
              {f.valor > 0 ? "+" : ""}
              {porciento(f.valor)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );

export const SubenYBajan: React.FC<{
  titulo: string;
  suben: { titulo: string; tono: Tono; filas: Valor[] };
  bajan: { titulo: string; tono: Tono; filas: Valor[] };
  pie: string;
}> = ({ titulo, suben, bajan, pie }) => (
  <>
    <Titulo>{titulo}</Titulo>
    <Lista {...suben} />
    <Lista {...bajan} />
    <p className="mt-2 text-sm text-gray-300">{pie}</p>
  </>
);

const CAMPO =
  "mt-1 h-14 w-full rounded-xl border border-gray-500 bg-gray-900 px-3 font-bold text-tinta outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400";

export const Calculadora: React.FC<{ indices: Precios["indices"] }> = ({ indices }) => {
  const [final, indiceFinal] = indices[indices.length - 1];
  const opciones = indices.slice(0, -1).reverse();
  const [mes, setMes] = useState(opciones[Math.min(11, opciones.length - 1)][0]);
  const [monto, setMonto] = useState(100_000);
  const inicial = opciones.find(([m]) => m === mes)?.[1] ?? indiceFinal;
  const hoy = (monto * indiceFinal) / inicial;
  return (
    <>
      <Titulo>Cuánto vale hoy su plata</Titulo>
      <label className="text-base">
        Lo que compraba con
        <input
          inputMode="numeric"
          autoComplete="off"
          value={monto ? monto.toLocaleString("es-AR") : ""}
          onChange={(e) => setMonto(Number(e.target.value.replace(/\D/g, "").slice(0, 10)))}
          className={`${CAMPO} text-2xl tabular-nums`}
        />
      </label>
      <label className="mt-3 text-base">
        en
        <select value={mes} onChange={(e) => setMes(e.target.value)} className={`${CAMPO} text-lg`}>
          {opciones.map(([m]) => (
            <option key={m} value={m}>
              {mesYAnio(m)}
            </option>
          ))}
        </select>
      </label>
      <div className={`mt-4 rounded-2xl px-4 py-3 ${TONO[tonoContra(hoy, monto)]}`}>
        <p className="text-base">en {mesYAnio(final)} le cuesta</p>
        <p className="whitespace-nowrap text-[min(2.5rem,10vw)] font-extrabold leading-tight tabular-nums">{pesos(hoy)}</p>
        <p className="text-lg font-semibold">
          {pesos(Math.abs(hoy - monto))} {hoy < monto ? "menos" : "más"}
        </p>
      </div>
    </>
  );
};
