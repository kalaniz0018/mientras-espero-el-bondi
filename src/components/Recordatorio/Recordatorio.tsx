import React, { useEffect, useRef, useState } from "react";
import { Card } from "../UI/Card";
import { MoreButton } from "../UI/MoreButton";
import { etiquetaFecha, hoyISO } from "./fechaPendiente";

type Item = {
  id: string;
  texto: string;
  hora: string;
  hecho: boolean;
  origen?: string;
};
type Guardado = { fecha: string; items: Item[]; pendientes: Item[] };
type Lista = "items" | "pendientes";

const KEY = "meeb:parahoy";
const VISIBLES = 8;

const nuevoId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const esItem = (x: unknown): x is Item => {
  const i = x as Item;
  return (
    !!i &&
    typeof i.id === "string" &&
    typeof i.texto === "string" &&
    typeof i.hora === "string" &&
    typeof i.hecho === "boolean" &&
    (i.origen === undefined || typeof i.origen === "string")
  );
};

const pasarDia = (d: Guardado): Guardado => {
  const hoy = hoyISO();
  if (d.fecha === hoy) return d;
  const pendientes = [
    ...d.pendientes,
    ...d.items.map((i) => ({ ...i, origen: i.origen ?? d.fecha })),
  ].filter((i) => !i.hecho);
  return { fecha: hoy, items: [], pendientes };
};

const leer = (): Guardado => {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s && typeof s.fecha === "string") {
      return pasarDia({
        fecha: s.fecha,
        items: Array.isArray(s.items) ? s.items.filter(esItem) : [],
        pendientes: Array.isArray(s.pendientes)
          ? s.pendientes.filter(esItem)
          : [],
      });
    }
  } catch {
    return { fecha: hoyISO(), items: [], pendientes: [] };
  }
  return { fecha: hoyISO(), items: [], pendientes: [] };
};

const ordenar = (items: Item[], recien: Set<string>) => {
  const abiertos = items.filter((i) => !i.hecho || recien.has(i.id));
  const conHora = abiertos
    .filter((i) => i.hora)
    .sort((a, b) => a.hora.localeCompare(b.hora));
  const sinHora = abiertos.filter((i) => !i.hora);
  const hechos = items.filter((i) => i.hecho && !recien.has(i.id));
  return [...conHora, ...sinHora, ...hechos];
};

const HoraChip: React.FC<{ valor: string; onChange: (v: string) => void }> = ({
  valor,
  onChange,
}) => {
  const ref = useRef<HTMLInputElement>(null);
  const abrir = () => {
    try {
      ref.current?.showPicker?.();
    } catch {
      ref.current?.focus();
    }
  };
  return (
    <label
      className={`relative flex h-12 min-w-[48px] shrink-0 items-center justify-center rounded-xl border px-3 text-base font-semibold tabular-nums ${
        valor
          ? "border-emerald-400 text-emerald-300"
          : "border-gray-600 text-gray-300"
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

const Fila: React.FC<{
  item: Item;
  chica?: boolean;
  etiqueta?: string | null;
  saliendo: boolean;
  editando: boolean;
  onTildar: () => void;
  onEditar: () => void;
  onGuardar: (texto: string, hora: string) => void;
  onBorrar: () => void;
}> = ({
  item,
  chica,
  etiqueta,
  saliendo,
  editando,
  onTildar,
  onEditar,
  onGuardar,
  onBorrar,
}) => {
  const [texto, setTexto] = useState(item.texto);
  const [hora, setHora] = useState(item.hora);

  useEffect(() => {
    if (editando) {
      setTexto(item.texto);
      setHora(item.hora);
    }
  }, [editando, item.texto, item.hora]);

  if (editando) {
    return (
      <li className="border-b border-gray-700/60 py-2 last:border-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onGuardar(texto, hora);
          }}
          className="rounded-xl bg-gray-900/60 p-2"
        >
          <div className="flex gap-2">
            <input
              autoFocus
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") onGuardar(item.texto, item.hora);
              }}
              maxLength={120}
              aria-label="Editar texto"
              className="h-12 min-w-0 flex-1 rounded-xl border border-gray-600 bg-gray-900 px-3 text-base text-white outline-none focus:border-emerald-400"
            />
            <HoraChip valor={hora} onChange={setHora} />
          </div>
          <div className="mt-2 flex gap-2">
            <button
              type="submit"
              className="h-11 flex-1 rounded-lg bg-emerald-400 text-sm font-bold text-gray-900 hover:bg-emerald-300"
            >
              Guardar
            </button>
            <button
              type="button"
              onClick={onBorrar}
              className="h-11 flex-1 rounded-lg border border-gray-600 text-sm font-semibold text-red-300 hover:bg-white/5"
            >
              Borrar
            </button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li
      className={`flex min-h-[48px] items-center gap-1 border-b border-gray-700/60 transition-opacity duration-300 last:border-0 ${
        saliendo ? "opacity-50" : "opacity-100"
      }`}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={item.hecho}
        aria-label={
          item.hecho
            ? `Desmarcar: ${item.texto}`
            : `Marcar hecho: ${item.texto}`
        }
        onClick={onTildar}
        className="-ml-2 flex h-11 w-11 shrink-0 items-center justify-center"
      >
        <span
          className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-sm font-bold transition-all duration-300 ${
            item.hecho
              ? "scale-90 border-emerald-400 bg-emerald-400 text-gray-900"
              : "border-gray-500 text-transparent"
          }`}
        >
          ✓
        </span>
      </button>
      <button
        type="button"
        onClick={onEditar}
        className={`min-h-[44px] min-w-0 flex-1 break-words py-2 text-left transition-colors duration-300 ${
          chica ? "text-sm" : "text-base"
        } ${item.hecho ? "text-gray-400 line-through" : chica ? "text-gray-400" : "text-gray-100"}`}
      >
        {item.texto}
      </button>
      {item.hora && (
        <span
          className={`shrink-0 rounded-md px-2 py-1 text-sm font-semibold tabular-nums ${
            item.hecho
              ? "bg-gray-700/50 text-gray-400"
              : "bg-gray-700 text-gray-100"
          }`}
        >
          {item.hora}
        </span>
      )}
      {etiqueta && (
        <span className="ml-1 shrink-0 whitespace-nowrap rounded-full bg-gray-700 px-2 py-0.5 text-xs font-medium text-gray-300">
          {etiqueta}
        </span>
      )}
    </li>
  );
};

export const Recordatorio: React.FC<{ className?: string }> = ({
  className = "",
}) => {
  const [datos, setDatos] = useState<Guardado>(leer);
  const [texto, setTexto] = useState("");
  const [hora, setHora] = useState("");
  const [editando, setEditando] = useState<string | null>(null);
  const [recien, setRecien] = useState<Set<string>>(new Set());
  const [mostrar, setMostrar] = useState(VISIBLES);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(datos));
    } catch {
      return;
    }
  }, [datos]);

  useEffect(() => {
    const revisar = () => setDatos((d) => pasarDia(d));
    window.addEventListener("focus", revisar);
    document.addEventListener("visibilitychange", revisar);
    return () => {
      window.removeEventListener("focus", revisar);
      document.removeEventListener("visibilitychange", revisar);
    };
  }, []);

  const agregar = (e: React.FormEvent) => {
    e.preventDefault();
    const t = texto.trim();
    if (!t) return;
    setDatos((d) => {
      const al = pasarDia(d);
      return {
        ...al,
        items: [...al.items, { id: nuevoId(), texto: t, hora, hecho: false }],
      };
    });
    setTexto("");
    setHora("");
  };

  const cambiar = (lista: Lista, id: string, fn: (i: Item) => Item | null) => {
    setDatos((d) => ({
      ...d,
      [lista]: d[lista]
        .map((i) => (i.id === id ? fn(i) : i))
        .filter((i): i is Item => i !== null),
    }));
  };

  const tildar = (lista: Lista, item: Item) => {
    cambiar(lista, item.id, (i) => ({ ...i, hecho: !i.hecho }));
    if (!item.hecho) {
      setRecien((r) => new Set(r).add(item.id));
      window.setTimeout(() => {
        setRecien((r) => {
          const n = new Set(r);
          n.delete(item.id);
          return n;
        });
      }, 400);
    }
  };

  const guardar = (lista: Lista, id: string, t: string, h: string) => {
    const limpio = t.trim();
    cambiar(lista, id, (i) =>
      limpio ? { ...i, texto: limpio, hora: h } : null,
    );
    setEditando(null);
  };

  const borrar = (lista: Lista, id: string) => {
    cambiar(lista, id, () => null);
    setEditando(null);
  };

  const lista = ordenar(datos.items, recien);
  const pendientes = ordenar(datos.pendientes, recien);

  const fila = (l: Lista, item: Item, chica?: boolean) => (
    <Fila
      key={item.id}
      item={item}
      chica={chica}
      etiqueta={chica ? etiquetaFecha(item.origen, datos.fecha) : null}
      saliendo={recien.has(item.id)}
      editando={editando === item.id}
      onTildar={() => tildar(l, item)}
      onEditar={() => setEditando(item.id)}
      onGuardar={(t, h) => guardar(l, item.id, t, h)}
      onBorrar={() => borrar(l, item.id)}
    />
  );

  return (
    <div className={className}>
      <Card title="Recordatorios" icon="🗓️">
        <form onSubmit={agregar} className="mt-2 flex gap-2">
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Escribí algo para hoy…"
            maxLength={120}
            aria-label="Nuevo ítem para hoy"
            className="h-12 min-w-0 flex-1 rounded-xl border border-gray-600 bg-gray-900 px-3 text-base text-white placeholder-gray-400 outline-none focus:border-emerald-400"
          />
          <HoraChip valor={hora} onChange={setHora} />
          <button
            type="submit"
            disabled={!texto.trim()}
            aria-label="Agregar"
            className="h-12 w-12 shrink-0 rounded-xl bg-emerald-400 text-2xl font-bold text-gray-900 transition hover:bg-emerald-300 disabled:opacity-40"
          >
            +
          </button>
        </form>

        {lista.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-400">
            Nada para hoy. ¡Buen día!
          </p>
        ) : (
          <ul className="mt-2">
            {lista.slice(0, mostrar).map((i) => fila("items", i))}
          </ul>
        )}
        <MoreButton
          shown={Math.min(mostrar, lista.length)}
          total={lista.length}
          first={VISIBLES}
          step={VISIBLES}
          onChange={setMostrar}
        />

        {pendientes.length > 0 && (
          <div className="mt-3 border-t border-gray-700 pt-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              Pendientes anteriores
            </h3>
            <ul>{pendientes.map((i) => fila("pendientes", i, true))}</ul>
          </div>
        )}
      </Card>
    </div>
  );
};
