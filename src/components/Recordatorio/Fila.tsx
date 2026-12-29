import React, { useState } from "react";
import type { Alcance, Toma } from "./datos";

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
  toma: Toma;
  tono?: Tono;
  onTildar: () => void;
  onEditar: (texto: string, hora: string, alcance: Alcance) => void;
  onBorrar: (alcance: Alcance) => void;
}> = ({ toma, tono = "normal", onTildar, onEditar, onBorrar }) => {
  const [editando, setEditando] = useState(false);
  const [pregunta, setPregunta] = useState<"editar" | "borrar" | null>(null);
  const [texto, setTexto] = useState(toma.texto);
  const [hora, setHora] = useState(toma.hora);

  const cerrar = () => {
    setEditando(false);
    setPregunta(null);
  };

  const aplicar = (accion: "editar" | "borrar", alcance: Alcance) => {
    if (accion === "borrar") onBorrar(alcance);
    else onEditar(texto.trim(), hora, alcance);
    cerrar();
  };

  const pedir = (accion: "editar" | "borrar") => {
    if (toma.repetida) setPregunta(accion);
    else aplicar(accion, "una");
  };

  if (editando) {
    const boton = "h-11 flex-1 rounded-lg text-sm font-semibold";
    return (
      <li>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (texto.trim()) pedir("editar");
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
              required={!!toma.repetida}
              aria-label="Editar hora"
              className="h-12 rounded-xl border border-gray-600 bg-gray-900 px-2 text-base text-white [color-scheme:dark]"
            />
          </div>
          {pregunta ? (
            <div className="mt-2">
              <p className="mb-2 text-sm text-gray-300">
                {pregunta === "borrar" ? "Borrar" : "Guardar"}:
              </p>
              <div className="flex gap-2">
                <button type="button" onClick={() => aplicar(pregunta, "una")} className={`${boton} border border-gray-600`}>
                  Solo esta vez
                </button>
                <button type="button" onClick={() => aplicar(pregunta, "todas")} className={`${boton} border border-gray-600`}>
                  Toda la repetición
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-2 flex gap-2">
              <button type="submit" className={`${boton} bg-emerald-400 text-gray-900`}>
                Guardar
              </button>
              <button type="button" onClick={() => pedir("borrar")} className={`${boton} border border-gray-600 text-red-300`}>
                Borrar
              </button>
            </div>
          )}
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
        aria-checked={toma.hecho}
        aria-label={toma.hecho ? `Desmarcar: ${toma.texto}` : `Marcar hecho: ${toma.texto}`}
        onClick={onTildar}
        className="flex h-11 w-11 shrink-0 items-center justify-center"
      >
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-sm font-bold ${
            toma.hecho ? "border-emerald-400 bg-emerald-400 text-gray-900" : "border-gray-500 text-transparent"
          }`}
        >
          ✓
        </span>
      </button>
      <button
        type="button"
        onClick={() => {
          setTexto(toma.texto);
          setHora(toma.hora);
          setEditando(true);
        }}
        className="min-h-[44px] min-w-0 flex-1 break-words py-1.5 text-left"
      >
        <span className={`block text-base ${toma.hecho ? "text-gray-400 line-through" : "text-gray-100"}`}>
          {toma.texto}
        </span>
        {toma.repetida && (
          <span className="block text-xs text-gray-400">
            Día {toma.repetida.dia} de {toma.repetida.total}
          </span>
        )}
      </button>
      {toma.hora && (
        <span className={`shrink-0 pr-2 text-base font-semibold tabular-nums ${HORA[tono]}`}>{toma.hora}</span>
      )}
    </li>
  );
};
