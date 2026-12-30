// Gráficos del "Ver más". Cada tipo responde una pregunta distinta (ver Grafico en tipos.ts).
import React, { useState } from "react";
import { pesos, porciento } from "../../services/indec";
import { TONO, type Contra, type Curva, type Barras, type Grafico, type Punto, type Signo, type Tono } from "./tipos";

const ANCHO = 300;

const LINEA: Record<Tono, string> = {
  mejor: "stroke-emerald-400",
  peor: "stroke-red-400",
  neutro: "stroke-sky-400",
};
const RELLENO: Record<Tono, string> = {
  mejor: "fill-emerald-400",
  peor: "fill-red-400",
  neutro: "fill-sky-400",
};

type Formato = { enPesos?: boolean; enteros?: boolean };
const formato = (v: number, { enPesos, enteros }: Formato) =>
  enPesos ? pesos(v) : enteros ? `${Math.round(v)}%` : porciento(v);

const Titulo: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="mb-1 mt-3 text-pretty text-base font-bold leading-snug">{children}</h3>
);

const describir = (titulo: string, puntos: Punto[], f: Formato) =>
  `${titulo}: ${puntos.map((p) => `${p.fecha} ${p.anio ?? ""} ${formato(p.valor, f)}`).join(", ")}`;

/** Fechas abajo del gráfico. Con muchas, se saltean para que no se pisen; el año va en las puntas. */
const Fechas: React.FC<{ puntos: Punto[]; x: (i: number) => number; y: number }> = ({ puntos, x, y }) => {
  const ultimo = puntos.length - 1;
  const todas = puntos.length < 7;
  const seVe = (i: number) => todas || i === 0 || (i > 1 && (ultimo - i) % 2 === 0);
  return (
    <g className="fill-gray-200" textAnchor="middle">
      {puntos.map((p, i) => (
        <React.Fragment key={i}>
          {seVe(i) && <text x={x(i)} y={y} fontSize="12">{p.fecha}</text>}
          {p.anio && (todas || i === 0 || i === ultimo) && (
            <text x={x(i)} y={y + 13} fontSize="11">{p.anio}</text>
          )}
        </React.Fragment>
      ))}
    </g>
  );
};

/** Número arriba de un punto, con borde del color del fondo para que la línea no lo tape. */
const Numero: React.FC<{ x: number; y: number; borde: number; chico?: boolean; children: string }> = ({
  x,
  y,
  borde,
  chico,
  children,
}) => (
  <text
    x={Math.max(borde, Math.min(ANCHO - borde, x))}
    y={y}
    fontSize={chico ? 13 : 16}
    fontWeight="700"
    textAnchor="middle"
    strokeWidth="5"
    strokeLinejoin="round"
    paintOrder="stroke"
    className="fill-tinta stroke-gray-800"
  >
    {children}
  </text>
);

const Toques: React.FC<{ n: number; x: (i: number) => number; ancho: number; alto: number; onTocar: (i: number) => void }> = ({
  n,
  x,
  ancho,
  alto,
  onTocar,
}) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <rect
        key={i}
        x={x(i) - ancho / 2}
        y="0"
        width={ancho}
        height={alto}
        className="cursor-pointer fill-transparent"
        onClick={() => onTocar(i)}
      />
    ))}
  </>
);

const BASE = 108;

/** Cómo venía un dato. Arranca siempre desde cero, para no exagerar los cambios. */
const GraficoCurva: React.FC<{ g: Curva; tono: Tono }> = ({ g, tono }) => {
  const n = g.puntos.length;
  const [sel, setSel] = useState(n - 1);
  const margen = g.enPesos ? 30 : 24;
  const x = (i: number) => margen + (i * (ANCHO - margen * 2)) / (n - 1);
  const maximo = Math.max(...g.puntos.map((p) => p.valor));
  const y = (v: number) => BASE - (v / maximo) * (BASE - 30);
  const linea = g.puntos.map((p, i) => `${x(i)},${y(p.valor)}`).join(" ");
  const borde = g.enPesos ? 48 : 27;
  return (
    <svg viewBox={`0 0 ${ANCHO} ${BASE + 32}`} className="w-full" role="img" aria-label={describir(g.titulo, g.puntos, g)}>
      <polygon points={`${x(0)},${BASE} ${linea} ${x(n - 1)},${BASE}`} className={RELLENO[tono]} opacity="0.25" />
      <polyline points={linea} fill="none" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" className={LINEA[tono]} />
      <line x1="10" x2="290" y1={BASE} y2={BASE} className="stroke-tinta" />
      {g.puntos.map((p, i) => (
        <circle
          key={i}
          cx={x(i)}
          cy={y(p.valor)}
          r={i === sel ? 7 : n < 7 ? 5 : 3}
          className={i === sel ? "fill-tinta" : RELLENO[tono]}
        />
      ))}
      {g.puntos.map(
        (p, i) =>
          (i === sel || n < 7) && (
            <Numero key={i} x={x(i)} y={y(p.valor) - 12} borde={borde} chico={i !== sel}>
              {formato(p.valor, g)}
            </Numero>
          ),
      )}
      <Fechas puntos={g.puntos} x={x} y={BASE + 16} />
      <Toques n={n} x={x} ancho={(ANCHO - margen * 2) / (n - 1)} alto={BASE + 32} onTocar={setSel} />
    </svg>
  );
};

/** Sueldos contra precios. Acá sí hay zoom: desde cero, las dos líneas se verían pegadas. */
const GraficoContra: React.FC<{ g: Contra }> = ({ g }) => {
  const n = g.puntos.length;
  const [sel, setSel] = useState(n - 1);
  const todos = g.puntos.flatMap((p) => [p.valor, p.precios]);
  const minimo = Math.min(...todos);
  const rango = Math.max(...todos) - minimo || 1;
  const x = (i: number) => 14 + (i * 272) / (n - 1);
  const y = (v: number) => 136 - ((v - minimo) / rango) * 118;
  const elegido = g.puntos[sel];
  const tono: Tono = elegido.valor > elegido.precios ? "mejor" : elegido.valor < elegido.precios ? "peor" : "neutro";

  // Entre las dos líneas: verde si ganan los sueldos, rojo si ganan los precios.
  const franjas = g.puntos.slice(1).flatMap((b, i) => {
    const a = g.puntos[i];
    const antes = a.valor - a.precios;
    const despues = b.valor - b.precios;
    const punto = (en: number, v: number) => `${x(en)},${y(v)}`;
    const franja = (gana: number, puntos: string) => ({ clase: RELLENO[gana > 0 ? "mejor" : "peor"], puntos });
    if (antes * despues >= 0)
      return [
        franja(
          antes || despues,
          [punto(i, a.valor), punto(i + 1, b.valor), punto(i + 1, b.precios), punto(i, a.precios)].join(" "),
        ),
      ];
    const k = antes / (antes - despues);
    const cruce = punto(i + k, a.valor + (b.valor - a.valor) * k);
    return [
      franja(antes, [punto(i, a.valor), cruce, punto(i, a.precios)].join(" ")),
      franja(despues, [cruce, punto(i + 1, b.valor), punto(i + 1, b.precios)].join(" ")),
    ];
  });

  const linea = (clave: "valor" | "precios") => g.puntos.map((p, i) => `${x(i)},${y(p[clave])}`).join(" ");
  return (
    <>
      <p className={`mb-2 rounded-lg px-3 py-2 text-sm font-semibold ${TONO[tono]}`} aria-live="off">
        {elegido.fecha} {elegido.anio}: sueldos {porciento(elegido.valor)}, precios {porciento(elegido.precios)}
      </p>
      <svg
        viewBox={`0 0 ${ANCHO} 192`}
        className="w-full"
        role="img"
        aria-label={`${g.titulo}: ${g.puntos.map((p) => `${p.fecha} ${p.anio}, sueldos ${porciento(p.valor)}, precios ${porciento(p.precios)}`).join("; ")}`}
      >
        {franjas.map((f, i) => (
          <polygon key={i} points={f.puntos} className={f.clase} opacity="0.4" />
        ))}
        <line x1={x(sel)} x2={x(sel)} y1="10" y2="142" className="stroke-tinta" />
        <polyline points={linea("precios")} fill="none" strokeWidth="3" strokeDasharray="6 4" className="stroke-tinta" />
        <polyline points={linea("valor")} fill="none" strokeWidth="4" strokeLinejoin="round" className="stroke-sky-400" />
        <Fechas puntos={g.puntos} x={x} y={157} />
        <g fontSize="13" className="fill-tinta">
          <line x1="6" x2="30" y1="185" y2="185" strokeWidth="4" className="stroke-sky-400" />
          <text x="36" y="189">Sueldos</text>
          <line x1="110" x2="134" y1="185" y2="185" strokeWidth="3" strokeDasharray="6 4" className="stroke-tinta" />
          <text x="140" y="189">Precios</text>
        </g>
        <Toques n={n} x={x} ancho={24} alto={172} onTocar={setSel} />
      </svg>
    </>
  );
};

/** Mejor o peor que un año antes: barras para arriba o para abajo de cero. */
const GraficoSigno: React.FC<{ g: Signo }> = ({ g }) => {
  const n = g.puntos.length;
  const [sel, setSel] = useState(n - 1);
  const valores = g.puntos.map((p) => p.valor);
  const maximo = Math.max(0, ...valores);
  const minimo = Math.min(0, ...valores);
  const x = (i: number) => 14 + (i * 272) / (n - 1);
  const y = (v: number) => 24 + ((maximo - v) / (maximo - minimo || 1)) * 112;
  // El número es más ancho que su barra: también tiene que quedar fuera de las de al lado.
  const cercanos = valores.slice(Math.max(0, sel - 1), sel + 2);
  const yNumero = valores[sel] < 0 ? y(Math.min(...cercanos)) + 17 : y(Math.max(...cercanos)) - 7;
  return (
    <>
      <svg viewBox={`0 0 ${ANCHO} 184`} className="w-full" role="img" aria-label={describir(g.titulo, g.puntos, {})}>
        {valores.map((valor, i) => (
          <rect
            key={i}
            x={x(i) - 9}
            y={Math.min(y(valor), y(0))}
            width="18"
            height={Math.max(2, Math.abs(y(valor) - y(0)))}
            rx="3"
            className={RELLENO[valor > 0 ? "mejor" : "peor"]}
            opacity={i === sel ? 1 : 0.5}
          />
        ))}
        <line x1="0" x2={ANCHO} y1={y(0)} y2={y(0)} strokeWidth="1.5" className="stroke-tinta" />
        <Numero x={x(sel)} y={yNumero} borde={27}>
          {porciento(valores[sel])}
        </Numero>
        <Fechas puntos={g.puntos} x={x} y={167} />
        <Toques n={n} x={x} ancho={24} alto={184} onTocar={setSel} />
      </svg>
      <p className="mt-1 text-sm text-gray-200">Arriba de la línea, mejor que un año antes. Abajo, peor.</p>
    </>
  );
};

const BARRA: Record<Tono, string> = { mejor: "bg-emerald-400", peor: "bg-red-400", neutro: "bg-sky-400" };

const GraficoBarras: React.FC<{ g: Barras }> = ({ g }) => {
  const maximo = Math.max(...g.filas.map((f) => f.valor));
  const { promedio } = g;
  return (
    <>
      <ul className={g.filas.length > 4 ? "space-y-1.5" : "space-y-2.5"}>
        {g.filas.map((f) => {
          const tono: Tono = promedio && f.valor > promedio.valor ? "peor" : "neutro";
          return (
            <li key={f.nombre}>
              <div className="mb-0.5 flex justify-between gap-3 text-base font-semibold leading-tight">
                <span>{f.nombre}</span>
                <span className="whitespace-nowrap tabular-nums">{formato(f.valor, g)}</span>
              </div>
              <div className={`overflow-hidden rounded bg-gray-700 ${g.filas.length > 4 ? "h-2.5" : "h-3.5"}`}>
                <div
                  className={`h-full rounded ${BARRA[tono]}`}
                  style={{ width: `${(f.valor / maximo) * 100}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      {promedio && (
        <p className="mt-2 text-sm text-gray-200">
          En rojo, más que {promedio.texto}: {porciento(promedio.valor)}
        </p>
      )}
    </>
  );
};
export const VerGrafico: React.FC<{ grafico: Grafico; tono: Tono }> = ({ grafico: g, tono }) => (
  <>
    <Titulo>{g.titulo}</Titulo>
    {g.tipo === "curva" && <GraficoCurva g={g} tono={tono} />}
    {g.tipo === "contra" && <GraficoContra g={g} />}
    {g.tipo === "signo" && <GraficoSigno g={g} />}
    {g.tipo === "barras" && <GraficoBarras g={g} />}
  </>
);

/** Cien personitas, y cuántas están en esa situación. */
export const DeCadaCien: React.FC<{ cuantos: number; texto: string; tono: Tono }> = ({ cuantos, texto, tono }) => (
  <>
    <Titulo>
      {cuantos === 1 ? "Una" : `Unas ${cuantos}`} de cada 100 {texto}
    </Titulo>
    <svg viewBox={`0 0 ${ANCHO} 60`} className="w-full" aria-hidden>
      {Array.from({ length: 100 }, (_, i) => {
        const x = (i % 25) * 12 + 6;
        const y = Math.floor(i / 25) * 15;
        return (
          <g key={i} className={i < cuantos ? RELLENO[tono] : "fill-gray-600"}>
            <circle cx={x} cy={y + 3} r="2.8" />
            <path d={`M${x - 4} ${y + 13}v-2.4a4 4 0 0 1 8 0v2.4z`} />
          </g>
        );
      })}
    </svg>
  </>
);
