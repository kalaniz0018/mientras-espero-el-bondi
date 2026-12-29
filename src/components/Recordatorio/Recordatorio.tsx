import React, { useEffect, useState } from "react";
import { Card } from "../UI/Card";
import { Alta } from "./Alta";
import { Fila, type Tono } from "./Fila";
import { armarVista, cambiar, escribir, leer, limpiar, porHora, type Item } from "./datos";
import { diaDe, minutosAhora, minutosDe, tituloDia } from "./fechas";

const ANTICIPO_MIN = 30;
const DESHACER_MS = 5_000;

type Plegable = "hechos" | "proximos" | "atrasados";

const useAhora = () => {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const actualizar = () => setAhora(Date.now());
    const t = window.setInterval(actualizar, 30_000);
    window.addEventListener("focus", actualizar);
    document.addEventListener("visibilitychange", actualizar);
    return () => {
      window.clearInterval(t);
      window.removeEventListener("focus", actualizar);
      document.removeEventListener("visibilitychange", actualizar);
    };
  }, []);
  return ahora;
};

const porDia = (items: Item[], orden: 1 | -1) =>
  [...new Set(items.map((t) => t.fecha))]
    .sort((a, b) => orden * a.localeCompare(b))
    .map((fecha) => ({ fecha, items: items.filter((t) => t.fecha === fecha).sort(porHora) }));

const Titulo: React.FC<{ children: React.ReactNode; destacado?: boolean }> = ({ children, destacado }) => (
  <h3 className={`mb-1 mt-3 text-xs font-semibold uppercase tracking-wide ${destacado ? "text-emerald-300" : "text-gray-400"}`}>
    {children}
  </h3>
);

export const Recordatorio: React.FC<{ className?: string }> = ({ className = "" }) => {
  const ahora = useAhora();
  const hoy = diaDe(ahora);
  const [items, setItems] = useState<Item[]>(() => leer(diaDe(Date.now())));
  const [abiertas, setAbiertas] = useState<Record<Plegable, boolean>>({ hechos: false, proximos: false, atrasados: false });
  const [deshacer, setDeshacer] = useState<Item | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => escribir(items), [items]);
  useEffect(() => setItems((l) => limpiar(l, hoy)), [hoy]);

  useEffect(() => {
    if (!deshacer) return;
    const t = window.setTimeout(() => setDeshacer(null), DESHACER_MS);
    return () => window.clearTimeout(t);
  }, [deshacer]);

  const vista = armarVista(items, hoy);
  const limite = minutosAhora(ahora) + ANTICIPO_MIN;
  const ya = vista.hoy.filter((t) => t.hora && minutosDe(t.hora) <= limite);
  const despues = vista.hoy.filter((t) => !ya.includes(t));

  const marcar = (item: Item, hecho: boolean) =>
    setItems((l) => cambiar(l, item.id, { hecho, hechoEn: hecho ? hoy : undefined }));

  const fila = (item: Item, tono?: Tono) => (
    <Fila
      key={item.id}
      item={item}
      tono={tono}
      onTildar={() => {
        marcar(item, !item.hecho);
        setDeshacer(item.hecho ? null : item);
      }}
      onEditar={(texto, hora) => setItems((l) => cambiar(l, item.id, { texto, hora }))}
      onBorrar={() => setItems((l) => l.filter((i) => i.id !== item.id))}
    />
  );

  const plegable = (id: Plegable, titulo: string, cantidad: number, contenido: React.ReactNode) =>
    cantidad > 0 && (
      <div className="border-b border-gray-700 last:border-0">
        <button
          type="button"
          aria-expanded={abiertas[id]}
          onClick={() => setAbiertas((a) => ({ ...a, [id]: !a[id] }))}
          className="flex min-h-[44px] w-full items-center gap-2 text-left text-sm font-semibold text-gray-200"
        >
          <span aria-hidden className="w-4 text-gray-400">
            {abiertas[id] ? "▾" : "▸"}
          </span>
          {titulo}
        </button>
        {abiertas[id] && <div className="pb-2">{contenido}</div>}
      </div>
    );

  const grupos = (lista: Item[], orden: 1 | -1) =>
    porDia(lista, orden).map((g) => (
      <div key={g.fecha}>
        <Titulo>{tituloDia(g.fecha, hoy)}</Titulo>
        <ul className="space-y-1.5">{g.items.map((t) => fila(t))}</ul>
      </div>
    ));

  const pasarAHoy = () =>
    setItems((l) => l.map((i) => (!i.hecho && i.fecha < hoy ? { ...i, fecha: hoy } : i)));

  const borrarAtrasados = () => {
    const ids = new Set(vista.atrasados.map((i) => i.id));
    setItems((l) => l.filter((i) => !ids.has(i.id)));
    setConfirmando(false);
  };

  return (
    <div className={className}>
      <Card title="Recordatorios" icon="🗓️">
        <Alta hoy={hoy} onAgregar={(item) => setItems((l) => [...l, item])} />

        {ya.length > 0 && (
          <>
            <Titulo destacado>Ahora</Titulo>
            <ul className="space-y-1.5">
              {ya.map((t) => fila(t, minutosDe(t.hora) <= minutosAhora(ahora) ? "atrasado" : "ahora"))}
            </ul>
          </>
        )}

        {despues.length > 0 && (
          <>
            <Titulo>Más tarde</Titulo>
            <ul className="space-y-1.5">{despues.map((t) => fila(t))}</ul>
          </>
        )}

        {vista.hoy.length === 0 && (
          <p className="py-4 text-center text-sm text-gray-400">Nada para hoy. ¡Buen día!</p>
        )}

        <div className="mt-2">
          {plegable(
            "hechos",
            `✓ ${vista.hechos.length} ${vista.hechos.length === 1 ? "hecho" : "hechos"}`,
            vista.hechos.length,
            <ul className="space-y-1.5">{vista.hechos.map((t) => fila(t, "hecho"))}</ul>,
          )}
          {plegable("proximos", `Próximos (${vista.proximos.length})`, vista.proximos.length, grupos(vista.proximos, 1))}
          {plegable(
            "atrasados",
            `Atrasados (${vista.atrasados.length})`,
            vista.atrasados.length,
            <>
              {grupos(vista.atrasados, -1)}
              {confirmando ? (
                <div className="mt-3">
                  <p className="mb-2 text-sm text-gray-300">{vista.atrasados.length === 1 ? "Borrar el atrasado?" : `Borrar los ${vista.atrasados.length} atrasados?`}</p>
                  <div className="flex gap-2">
                    <button type="button" onClick={borrarAtrasados} className="h-11 flex-1 rounded-lg border border-gray-600 text-sm font-semibold text-red-300">
                      Sí, borrar
                    </button>
                    <button type="button" onClick={() => setConfirmando(false)} className="h-11 flex-1 rounded-lg border border-gray-600 text-sm font-semibold">
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={pasarAHoy} className="h-11 flex-1 rounded-lg border border-gray-600 text-sm font-semibold text-emerald-300">
                    Pasar todo a hoy
                  </button>
                  <button type="button" onClick={() => setConfirmando(true)} className="h-11 flex-1 rounded-lg border border-gray-600 text-sm font-semibold text-red-300">
                    Borrar todo
                  </button>
                </div>
              )}
            </>,
          )}
        </div>

        {deshacer && (
          <div role="status" className="sticky bottom-3 mt-2 flex items-center justify-between gap-2 rounded-xl bg-gray-700 pl-3 text-sm font-semibold shadow-lg">
            Marcado como hecho
            <button
              type="button"
              onClick={() => {
                marcar(deshacer, false);
                setDeshacer(null);
              }}
              className="min-h-[44px] px-3 text-emerald-300"
            >
              Deshacer
            </button>
          </div>
        )}
      </Card>
    </div>
  );
};
