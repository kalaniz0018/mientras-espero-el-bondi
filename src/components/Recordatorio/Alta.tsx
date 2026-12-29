import React, { useState } from "react";
import { nuevoId, type Serie, type Suelto } from "./datos";
import { fechaCorta } from "./fechas";

type Extra = "hora" | "dia" | "repetir";

const CAMPO =
  "h-11 min-w-0 rounded-xl border border-gray-600 bg-gray-900 px-3 text-base text-white outline-none [color-scheme:dark] focus:border-emerald-400";

const Opcion: React.FC<{
  activa: boolean;
  abierta: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ activa, abierta, disabled, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    aria-expanded={abierta}
    className={`h-11 flex-1 rounded-lg text-sm font-semibold tabular-nums disabled:opacity-40 ${
      activa ? "bg-emerald-400/15 text-emerald-300" : "bg-gray-700/40 text-gray-300"
    } ${abierta ? "ring-1 ring-emerald-400" : ""}`}
  >
    {children}
  </button>
);

export const Alta: React.FC<{
  hoy: string;
  onSuelto: (s: Suelto) => void;
  onSerie: (s: Serie) => void;
}> = ({ hoy, onSuelto, onSerie }) => {
  const [texto, setTexto] = useState("");
  const [hora, setHora] = useState("");
  const [dia, setDia] = useState("");
  const [repetir, setRepetir] = useState(false);
  const [horas, setHoras] = useState([""]);
  const [hasta, setHasta] = useState("");
  const [abierta, setAbierta] = useState<Extra | null>(null);
  const [aviso, setAviso] = useState("");

  const fecha = dia && dia > hoy ? dia : hoy;
  const alternar = (e: Extra) => setAbierta((a) => (a === e ? null : e));

  const abrirRepetir = () => {
    if (!repetir) {
      setRepetir(true);
      setHoras([hora]);
      setAbierta("repetir");
    } else alternar("repetir");
  };

  const agregar = (e: React.FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    if (repetir) {
      const elegidas = [...new Set(horas.filter(Boolean))].sort();
      if (!elegidas.length || !hasta || hasta < fecha) {
        setAviso("Para repetir elegí al menos un horario y hasta qué día.");
        setAbierta("repetir");
        return;
      }
      onSerie({
        id: nuevoId(),
        texto: t,
        horarios: elegidas.map((h) => ({ id: nuevoId(), hora: h })),
        desde: fecha,
        hasta,
        marcas: {},
        cambios: {},
      });
    } else {
      onSuelto({ id: nuevoId(), texto: t, hora, fecha, hecho: false });
    }
    setTexto("");
    setHora("");
    setDia("");
    setRepetir(false);
    setHoras([""]);
    setHasta("");
    setAbierta(null);
    setAviso("");
  };

  return (
    <form onSubmit={agregar} className="mt-2">
      <div className="flex gap-2">
        <input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Escribí algo…"
          maxLength={120}
          aria-label="Nuevo recordatorio"
          className="h-12 min-w-0 flex-1 rounded-xl border border-gray-600 bg-gray-900 px-3 text-base text-white placeholder-gray-400 outline-none focus:border-emerald-400"
        />
        <button
          type="submit"
          disabled={!texto.trim()}
          aria-label="Agregar"
          className="h-12 w-12 shrink-0 rounded-xl bg-emerald-400 text-2xl font-bold text-gray-900 transition hover:bg-emerald-300 disabled:opacity-40"
        >
          +
        </button>
      </div>

      <div className="mt-2 flex gap-2">
        <Opcion activa={!!hora && !repetir} abierta={abierta === "hora"} disabled={repetir} onClick={() => alternar("hora")}>
          {(!repetir && hora) || "Hora"}
        </Opcion>
        <Opcion activa={fecha !== hoy} abierta={abierta === "dia"} onClick={() => alternar("dia")}>
          {fecha !== hoy ? fechaCorta(fecha) : "Día"}
        </Opcion>
        <Opcion activa={repetir} abierta={abierta === "repetir"} onClick={abrirRepetir}>
          Repetir
        </Opcion>
      </div>

      {abierta === "hora" && (
        <div className="mt-2 flex gap-2">
          <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} aria-label="Hora" className={`${CAMPO} flex-1`} />
          <button
            type="button"
            onClick={() => {
              setHora("");
              setAbierta(null);
            }}
            className="h-11 px-3 text-sm font-semibold text-gray-300"
          >
            Quitar
          </button>
        </div>
      )}

      {abierta === "dia" && (
        <label className="mt-2 flex items-center gap-2 text-sm text-gray-300">
          {repetir ? "Desde" : "Día"}
          <input type="date" value={fecha} min={hoy} onChange={(e) => setDia(e.target.value)} className={`${CAMPO} flex-1`} />
        </label>
      )}

      {abierta === "repetir" && (
        <div className="mt-2 space-y-2 rounded-xl bg-gray-900/50 p-2">
          {horas.map((h, i) => (
            <label key={i} className="flex items-center gap-2 text-sm text-gray-300">
              <span className="w-12">{i === 0 ? "A las" : "y"}</span>
              <input
                type="time"
                value={h}
                onChange={(e) => setHoras(horas.map((x, j) => (j === i ? e.target.value : x)))}
                className={`${CAMPO} flex-1`}
              />
              {horas.length > 1 && (
                <button
                  type="button"
                  aria-label="Quitar horario"
                  onClick={() => setHoras(horas.filter((_, j) => j !== i))}
                  className="h-11 w-11 text-gray-400"
                >
                  ✕
                </button>
              )}
            </label>
          ))}
          <button type="button" onClick={() => setHoras([...horas, ""])} className="min-h-[44px] text-sm font-semibold text-emerald-400">
            + Otro horario
          </button>
          <label className="flex items-center gap-2 text-sm text-gray-300">
            <span className="w-12">Hasta</span>
            <input type="date" value={hasta} min={fecha} onChange={(e) => setHasta(e.target.value)} className={`${CAMPO} flex-1`} />
          </label>
          <button
            type="button"
            onClick={() => {
              setRepetir(false);
              setAbierta(null);
              setAviso("");
            }}
            className="min-h-[44px] w-full text-sm font-semibold text-gray-300"
          >
            No repetir
          </button>
        </div>
      )}

      {aviso && (
        <p role="alert" className="mt-2 text-sm text-amber-300">
          {aviso}
        </p>
      )}
    </form>
  );
};
