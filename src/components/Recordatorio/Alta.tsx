import React, { useRef, useState } from "react";
import { nuevoId, type Item } from "./datos";
import { horaDe } from "./fechas";

const HoraChip: React.FC<{ valor: string; onChange: (v: string) => void }> = ({ valor, onChange }) => {
  const ref = useRef<HTMLInputElement>(null);
  const abrir = () => {
    if (!valor) onChange(horaDe(Date.now()));
    try {
      ref.current?.showPicker?.();
    } catch {
      ref.current?.focus();
    }
  };
  return (
    <label
      className={`relative flex h-12 min-w-[48px] shrink-0 items-center justify-center rounded-xl border px-3 text-base font-semibold tabular-nums ${
        valor ? "border-emerald-400 text-emerald-300" : "border-gray-600 text-gray-300"
      }`}
    >
      <span aria-hidden="true">{valor || "🕒"}</span>
      <input
        ref={ref}
        type="time"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        onClick={abrir}
        aria-label="Hora (opcional)"
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </label>
  );
};

export const Alta: React.FC<{
  hoy: string;
  onAgregar: (item: Item) => void;
}> = ({ hoy, onAgregar }) => {
  const [texto, setTexto] = useState("");
  const [hora, setHora] = useState("");

  const agregar = (e: React.FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    onAgregar({ id: nuevoId(), texto: t, hora, fecha: hoy, hecho: false });
    setTexto("");
    setHora("");
  };

  return (
    <form onSubmit={agregar} className="mt-2 flex gap-2">
      <input
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder="Escribí algo para hoy…"
        maxLength={120}
        aria-label="Nuevo recordatorio"
        className="h-12 min-w-0 flex-1 rounded-xl border border-gray-600 bg-gray-900 px-3 text-base text-tinta placeholder-gray-400 outline-none focus:border-emerald-400"
      />
      <HoraChip valor={hora} onChange={setHora} />
      <button
        type="submit"
        disabled={!texto.trim()}
        aria-label="Agregar"
        className="h-12 w-12 shrink-0 rounded-xl bg-emerald-400 text-2xl font-bold text-gray-900 transition hover:bg-emerald-300 disabled:opacity-40 claro:disabled:opacity-100"
      >
        +
      </button>
    </form>
  );
};
