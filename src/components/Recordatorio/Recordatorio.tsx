import React, { useEffect, useState } from "react";
import { Card } from "../UI/Card";
import { Alta } from "./Alta";
import { Fila, type Tono } from "./Fila";
import { armarVista, cambiar, escribir, leer, limpiar, porHora, type Item } from "./datos";
import { diaDe, minutosAhora, minutosDe, tituloDia } from "./fechas";

const DESHACER_MS = 5_000;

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

const porDia = (items: Item[]) =>
  [...new Set(items.map((t) => t.fecha))]
    .sort((a, b) => b.localeCompare(a))
    .map((fecha) => ({ fecha, items: items.filter((t) => t.fecha === fecha).sort(porHora) }));

const Titulo: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="mb-1 mt-3 text-xs font-semibold uppercase tracking-wide text-gray-400">{children}</h3>
);

export const Recordatorio: React.FC<{ className?: string }> = ({ className = "" }) => {
  const ahora = useAhora();
  const hoy = diaDe(ahora);
  const [items, setItems] = useState<Item[]>(() => leer(diaDe(Date.now())));
  const [verHechos, setVerHechos] = useState(false);
  const [deshacer, setDeshacer] = useState<Item | null>(null);

  useEffect(() => escribir(items), [items]);
  useEffect(() => setItems((l) => limpiar(l, hoy)), [hoy]);

  useEffect(() => {
    if (!deshacer) return;
    const t = window.setTimeout(() => setDeshacer(null), DESHACER_MS);
    return () => window.clearTimeout(t);
  }, [deshacer]);

  const vista = armarVista(items, hoy);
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

  return (
    <div className={className}>
      <Card title="Recordatorios" icon="🗓️">
        <Alta hoy={hoy} onAgregar={(item) => setItems((l) => [...l, item])} />

        {vista.hoy.length > 0 && (
          <>
            <Titulo>Hoy</Titulo>
            <ul className="space-y-1.5">
              {vista.hoy.map((t) =>
                fila(t, t.hora && minutosDe(t.hora) < minutosAhora(ahora) ? "atrasado" : "normal"),
              )}
            </ul>
          </>
        )}

        {vista.hoy.length === 0 && (
          <p className="py-4 text-center text-sm text-gray-400">Nada para hoy. ¡Buen día!</p>
        )}

        {porDia(vista.atrasados).map((g) => (
          <div key={g.fecha}>
            <Titulo>{tituloDia(g.fecha, hoy)}</Titulo>
            <ul className="space-y-1.5">{g.items.map((t) => fila(t))}</ul>
          </div>
        ))}

        {vista.hechos.length > 0 && (
          <div className="mt-2">
            <button
              type="button"
              aria-expanded={verHechos}
              onClick={() => setVerHechos((v) => !v)}
              className="flex min-h-[44px] w-full items-center gap-2 text-left text-sm font-semibold text-gray-200"
            >
              <span aria-hidden className="w-4 text-gray-400">
                {verHechos ? "▾" : "▸"}
              </span>
              ✓ {vista.hechos.length} {vista.hechos.length === 1 ? "hecho" : "hechos"}
            </button>
            {verHechos && <ul className="space-y-1.5">{vista.hechos.map((t) => fila(t, "hecho"))}</ul>}
          </div>
        )}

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
