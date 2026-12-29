import React, { useEffect, useState } from "react";
import { Card } from "../UI/Card";
import { Alta } from "./Alta";
import { Fila, type Tono } from "./Fila";
import { armarVista, borrar, editar, escribir, leer, limpiar, porHora, tildar, type Datos, type Toma } from "./datos";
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

const porDia = (tomas: Toma[], orden: 1 | -1) =>
  [...new Set(tomas.map((t) => t.fecha))]
    .sort((a, b) => orden * a.localeCompare(b))
    .map((fecha) => ({ fecha, tomas: tomas.filter((t) => t.fecha === fecha).sort(porHora) }));

const Titulo: React.FC<{ children: React.ReactNode; destacado?: boolean }> = ({ children, destacado }) => (
  <h3 className={`mb-1 mt-3 text-xs font-semibold uppercase tracking-wide ${destacado ? "text-emerald-300" : "text-gray-400"}`}>
    {children}
  </h3>
);

export const Recordatorio: React.FC<{ className?: string }> = ({ className = "" }) => {
  const ahora = useAhora();
  const hoy = diaDe(ahora);
  const [datos, setDatos] = useState<Datos>(() => leer(diaDe(Date.now())));
  const [abiertas, setAbiertas] = useState<Record<Plegable, boolean>>({ hechos: false, proximos: false, atrasados: false });
  const [deshacer, setDeshacer] = useState<Toma | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => escribir(datos), [datos]);
  useEffect(() => setDatos((d) => limpiar(d, hoy)), [hoy]);

  useEffect(() => {
    if (!deshacer) return;
    const t = window.setTimeout(() => setDeshacer(null), DESHACER_MS);
    return () => window.clearTimeout(t);
  }, [deshacer]);

  const vista = armarVista(datos, hoy);
  const limite = minutosAhora(ahora) + ANTICIPO_MIN;
  const ya = vista.hoy.filter((t) => t.hora && minutosDe(t.hora) <= limite);
  const despues = vista.hoy.filter((t) => !ya.includes(t));

  const fila = (toma: Toma, tono?: Tono) => (
    <Fila
      key={toma.clave}
      toma={toma}
      tono={tono}
      onTildar={() => {
        setDatos((d) => tildar(d, toma, !toma.hecho, hoy));
        setDeshacer(toma.hecho ? null : toma);
      }}
      onEditar={(texto, hora, alcance) => setDatos((d) => editar(d, toma, texto, hora, alcance))}
      onBorrar={(alcance) => setDatos((d) => borrar(d, toma, alcance, hoy))}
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

  const grupos = (tomas: Toma[], orden: 1 | -1) =>
    porDia(tomas, orden).map((g) => (
      <div key={g.fecha}>
        <Titulo>{tituloDia(g.fecha, hoy)}</Titulo>
        <ul className="space-y-1.5">{g.tomas.map((t) => fila(t))}</ul>
      </div>
    ));

  const sueltosAtrasados = vista.atrasados.filter((t) => !t.repetida);

  const pasarAHoy = () =>
    setDatos((d) => ({
      ...d,
      sueltos: d.sueltos.map((s) => (!s.hecho && s.fecha < hoy ? { ...s, fecha: hoy } : s)),
    }));

  const borrarAtrasados = () => {
    setDatos((d) => vista.atrasados.reduce((acc, t) => borrar(acc, t, "una", hoy), d));
    setConfirmando(false);
  };

  return (
    <div className={className}>
      <Card title="Recordatorios" icon="🗓️">
        <Alta
          hoy={hoy}
          onSuelto={(s) => setDatos((d) => ({ ...d, sueltos: [...d.sueltos, s] }))}
          onSerie={(s) => setDatos((d) => ({ ...d, series: [...d.series, s] }))}
        />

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
                  {sueltosAtrasados.length > 0 && (
                    <button type="button" onClick={pasarAHoy} className="h-11 flex-1 rounded-lg border border-gray-600 text-sm font-semibold text-emerald-300">
                      Pasar todo a hoy
                    </button>
                  )}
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
                setDatos((d) => tildar(d, deshacer, false, hoy));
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
