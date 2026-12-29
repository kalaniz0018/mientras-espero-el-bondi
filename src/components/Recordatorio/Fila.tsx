import React, { useState } from "react";
import type { Item } from "./datos";

export type Tono = "normal" | "ahora" | "atrasado" | "hecho";

const BORDE: Record<Tono, string> = {
  normal: "border-gray-700",
  ahora: "border-emerald-400",
  atrasado: "border-amber-400",
  hecho: "border-gray-700",
};

const HORA: Record<Tono, string> = {
  normal: "text-gray-100",
  ahora: "text-emerald-300",
  atrasado: "text-amber-300",
  hecho: "text-gray-400",
};

export const Fila: React.FC<{
  item: Item;
  tono?: Tono;
  onTildar: () => void;
  onEditar: (texto: string, hora: string) => void;
  onBorrar: () => void;
}> = ({ item, tono = "normal", onTildar, onEditar, onBorrar }) => {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(item.texto);
  const [hora, setHora] = useState(item.hora);

  const cerrar = () => setEditando(false);

  if (editando) {
    const boton = "h-11 flex-1 rounded-lg text-sm font-semibold";
    return (
      <li>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!texto.trim()) return;
            onEditar(texto.trim(), hora);
            cerrar();
          }}
          className="rounded-xl border border-gray-600 bg-gray-900/60 p-2"
        >
          <div className="flex gap-2">
            <input
              autoFocus
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && cerrar()}
              maxLength={120}
              aria-label="Editar texto"
              className="h-12 min-w-0 flex-1 rounded-xl border border-gray-600 bg-gray-900 px-3 text-base text-white outline-none focus:border-emerald-400"
            />
            <input
              type="time"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
              aria-label="Editar hora"
              className="h-12 rounded-xl border border-gray-600 bg-gray-900 px-2 text-base text-white [color-scheme:dark]"
            />
          </div>
          <div className="mt-2 flex gap-2">
            <button type="submit" className={`${boton} bg-emerald-400 text-gray-900`}>
              Guardar
            </button>
            <button
              type="button"
              onClick={() => {
                onBorrar();
                cerrar();
              }}
              className={`${boton} border border-gray-600 text-red-300`}
            >
              Borrar
            </button>
          </div>
          <button type="button" onClick={cerrar} className="mt-1 h-11 w-full text-sm text-gray-400">
            Cancelar
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className={`flex min-h-[48px] items-center gap-1 rounded-xl border px-1 ${BORDE[tono]}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={item.hecho}
        aria-label={item.hecho ? `Desmarcar: ${item.texto}` : `Marcar hecho: ${item.texto}`}
        onClick={onTildar}
        className="flex h-11 w-11 shrink-0 items-center justify-center"
      >
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-sm font-bold ${
            item.hecho ? "border-emerald-400 bg-emerald-400 text-gray-900" : "border-gray-500 text-transparent"
          }`}
        >
          ✓
        </span>
      </button>
      <button
        type="button"
        onClick={() => {
          setTexto(item.texto);
          setHora(item.hora);
          setEditando(true);
        }}
        className="min-h-[44px] min-w-0 flex-1 break-words py-1.5 text-left"
      >
        <span className={`block text-base ${item.hecho ? "text-gray-400 line-through" : "text-gray-100"}`}>
          {item.texto}
        </span>
      </button>
      {item.hora && (
        <span className={`shrink-0 pr-2 text-base font-semibold tabular-nums ${HORA[tono]}`}>{item.hora}</span>
      )}
    </li>
  );
};
