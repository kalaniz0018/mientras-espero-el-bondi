import React, { useState } from "react";
import { nuevoId, type Item } from "./datos";
import { fechaCorta } from "./fechas";

type Extra = "hora" | "dia";

const CAMPO =
  "h-11 min-w-0 rounded-xl border border-gray-600 bg-gray-900 px-3 text-base text-white outline-none [color-scheme:dark] focus:border-emerald-400";

const Opcion: React.FC<{
  activa: boolean;
  abierta: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ activa, abierta, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-expanded={abierta}
    className={`h-11 flex-1 rounded-lg text-sm font-semibold tabular-nums ${
      activa ? "bg-emerald-400/15 text-emerald-300" : "bg-gray-700/40 text-gray-300"
    } ${abierta ? "ring-1 ring-emerald-400" : ""}`}
  >
    {children}
  </button>
);

export const Alta: React.FC<{
  hoy: string;
  onAgregar: (item: Item) => void;
}> = ({ hoy, onAgregar }) => {
  const [texto, setTexto] = useState("");
  const [hora, setHora] = useState("");
  const [dia, setDia] = useState("");
  const [abierta, setAbierta] = useState<Extra | null>(null);

  const fecha = dia && dia > hoy ? dia : hoy;
  const alternar = (e: Extra) => setAbierta((a) => (a === e ? null : e));

  const agregar = (e: React.FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    onAgregar({ id: nuevoId(), texto: t, hora, fecha, hecho: false });
    setTexto("");
    setHora("");
    setDia("");
    setAbierta(null);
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
        <Opcion activa={!!hora} abierta={abierta === "hora"} onClick={() => alternar("hora")}>
          {hora || "Hora"}
        </Opcion>
        <Opcion activa={fecha !== hoy} abierta={abierta === "dia"} onClick={() => alternar("dia")}>
          {fecha !== hoy ? fechaCorta(fecha) : "Día"}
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
          Día
          <input type="date" value={fecha} min={hoy} onChange={(e) => setDia(e.target.value)} className={`${CAMPO} flex-1`} />
        </label>
      )}
    </form>
  );
};
