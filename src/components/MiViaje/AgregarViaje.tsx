import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useAtras } from "../../hooks/useAtras";
import {
  COLECTIVOS_FRECUENTES,
  MAX_FAVORITOS,
  SUBTES,
  TRENES,
  buscarColectivo,
  nombreFavorito,
  type Favorito,
} from "../../services/transporte";
import {
  IconoCheck,
  IconoColectivo,
  IconoCruz,
  IconoSubte,
  IconoTren,
  IconoVolver,
} from "./Iconos";

type Pestania = "subte" | "colectivo" | "tren";

const PESTANIAS: { id: Pestania; nombre: string; Icono: React.FC<{ className?: string }> }[] = [
  { id: "subte", nombre: "Subte", Icono: IconoSubte },
  { id: "colectivo", nombre: "Colectivo", Icono: IconoColectivo },
  { id: "tren", nombre: "Tren", Icono: IconoTren },
];

const PASOS = ["Línea", "Ramal", "Parada"];

const Circulo: React.FC<{ marcado: boolean }> = ({ marcado }) =>
  marcado ? (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-gray-900">
      <IconoCheck className="h-4 w-4" />
    </span>
  ) : (
    <span className="h-6 w-6 shrink-0 rounded-full border-2 border-gray-400" />
  );

const Opcion: React.FC<{
  marcado: boolean;
  bloqueado: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ marcado, bloqueado, onClick, children }) => (
  <li>
    <button
      type="button"
      role="checkbox"
      aria-checked={marcado}
      disabled={bloqueado}
      onClick={onClick}
      className={`flex min-h-[52px] w-full items-center gap-3 rounded-xl border px-3 text-left text-base transition disabled:opacity-40 ${
        marcado
          ? "border-emerald-400 bg-emerald-900/40"
          : "border-gray-600 bg-gray-900/60 hover:bg-gray-700/60"
      }`}
    >
      <span className="flex min-w-0 flex-1 items-center gap-3">{children}</span>
      <Circulo marcado={marcado} />
    </button>
  </li>
);

const Pasos: React.FC<{ paso: number }> = ({ paso }) => (
  <ol className="flex items-start justify-between" aria-label={`Paso ${paso} de 3`}>
    {PASOS.map((nombre, i) => {
      const n = i + 1;
      const activo = n <= paso;
      return (
        <React.Fragment key={nombre}>
          <li className="flex w-16 flex-col items-center gap-1">
            <span
              aria-current={n === paso ? "step" : undefined}
              className={`flex h-9 w-9 items-center justify-center rounded-full text-base font-bold ${
                activo ? "bg-emerald-400 text-gray-900" : "bg-gray-600 text-gray-200"
              }`}
            >
              {n}
            </span>
            <span className={`text-sm ${activo ? "text-tinta" : "text-gray-400"}`}>
              {nombre}
            </span>
          </li>
          {n < 3 && (
            <li aria-hidden="true" className="mt-[18px] h-0.5 flex-1 bg-gray-600" />
          )}
        </React.Fragment>
      );
    })}
  </ol>
);

export const AgregarViaje: React.FC<{
  favoritos: Favorito[];
  onCerrar: () => void;
  onGuardar: (lista: Favorito[]) => void;
}> = ({ favoritos, onCerrar, onGuardar }) => {
  useAtras(onCerrar);
  const [elegidos, setElegidos] = useState<Favorito[]>(favoritos);
  const [pestania, setPestania] = useState<Pestania>(favoritos[0]?.tipo ?? "subte");
  const [paso, setPaso] = useState(1);
  const [numero, setNumero] = useState("");
  const [linea, setLinea] = useState("");
  const [ramales, setRamales] = useState<string[]>([]);
  const [paradas, setParadas] = useState<string[]>([]);
  const [ramal, setRamal] = useState("");
  const [error, setError] = useState("");
  const [buscando, setBuscando] = useState(false);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const cerrarRef = useRef(onCerrar);
  cerrarRef.current = onCerrar;

  const lleno = elegidos.length >= MAX_FAVORITOS;
  const cambio = JSON.stringify(elegidos) !== JSON.stringify(favoritos);

  useEffect(() => {
    tituloRef.current?.focus();
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && cerrarRef.current();
    window.addEventListener("keydown", esc);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener("keydown", esc);
    };
  }, []);

  const alternar = (f: Favorito) =>
    setElegidos((l) =>
      l.some((x) => x.id === f.id)
        ? l.filter((x) => x.id !== f.id)
        : l.length < MAX_FAVORITOS
          ? [...l, f]
          : l,
    );

  const quitar = (id: string) => setElegidos((l) => l.filter((x) => x.id !== id));

  const volverAlPaso1 = () => {
    setPaso(1);
    setNumero("");
    setLinea("");
    setRamal("");
    setError("");
  };

  const buscar = async (valor: string) => {
    const n = valor.trim();
    setNumero(n);
    if (!n) {
      setError("Escribí el número de la línea.");
      return;
    }
    setBuscando(true);
    setError("");
    const datos = await buscarColectivo(n);
    setBuscando(false);
    if (!datos) {
      setError(`No encontramos la línea ${n}.`);
      return;
    }
    setLinea(n);
    setRamales(datos.ramales);
    setParadas(datos.paradas);
    setPaso(2);
  };

  const elegirParada = (parada: string) => {
    const f: Favorito = {
      id: `colectivo-${linea}-${ramal}-${parada}`,
      tipo: "colectivo",
      linea,
      ramal,
      parada,
    };
    if (!elegidos.some((x) => x.id === f.id)) alternar(f);
    volverAlPaso1();
  };

  const volver = () => {
    if (pestania === "colectivo" && paso > 1) setPaso(paso - 1);
    else onCerrar();
  };

  const colectivos = elegidos.filter((f) => f.tipo === "colectivo");

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-stretch justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onCerrar}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="agregar-viaje-titulo"
        onClick={(e) => e.stopPropagation()}
        className="flex w-full flex-col bg-gray-800 text-gray-100 sm:max-h-[90vh] sm:max-w-md sm:rounded-2xl sm:border sm:border-gray-700"
      >
        <div className="flex items-center justify-between px-2 py-2">
          <button
            type="button"
            onClick={volver}
            aria-label={pestania === "colectivo" && paso > 1 ? "Volver al paso anterior" : "Volver"}
            className="flex h-11 w-11 items-center justify-center rounded-full text-gray-200 hover:bg-tinta/10"
          >
            <IconoVolver className="h-6 w-6" />
          </button>
          <h2
            id="agregar-viaje-titulo"
            ref={tituloRef}
            tabIndex={-1}
            className="text-lg font-bold outline-none"
          >
            Agregar a Mi viaje
          </h2>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="flex h-11 w-11 items-center justify-center rounded-full text-gray-200 hover:bg-tinta/10"
          >
            <IconoCruz className="h-6 w-6" />
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Tipo de transporte"
          className="mx-4 grid grid-cols-3 overflow-hidden rounded-xl border border-gray-600"
        >
          {PESTANIAS.map(({ id, nombre, Icono }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={pestania === id}
              onClick={() => setPestania(id)}
              className={`flex min-h-[48px] items-center justify-center gap-1.5 border-r border-gray-600 px-1 text-sm last:border-0 ${
                pestania === id
                  ? "bg-emerald-400 font-bold text-gray-900"
                  : "text-gray-200 hover:bg-gray-700"
              }`}
            >
              <Icono className="h-5 w-5 shrink-0" />
              {nombre}
            </button>
          ))}
        </div>

        <p className="mx-4 mt-2 text-sm text-gray-300">
          Podés elegir hasta {MAX_FAVORITOS} en total, sumando subte, colectivo y tren.
        </p>

        <div role="tabpanel" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 pt-3">
          {pestania === "subte" && (
            <>
              <h3 className="mb-2 text-base font-bold">Elegí las líneas</h3>
              <ul className="flex flex-col gap-2">
                {SUBTES.map((s) => {
                  const f: Favorito = { id: `subte-${s.linea}`, tipo: "subte", linea: s.linea };
                  const marcado = elegidos.some((x) => x.id === f.id);
                  return (
                    <Opcion
                      key={s.linea}
                      marcado={marcado}
                      bloqueado={lleno && !marcado}
                      onClick={() => alternar(f)}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base font-extrabold ${s.fondo} ${s.texto}`}
                      >
                        {s.linea}
                      </span>
                      {nombreFavorito(f)}
                    </Opcion>
                  );
                })}
              </ul>
            </>
          )}

          {pestania === "tren" && (
            <>
              <h3 className="mb-2 text-base font-bold">Elegí las líneas</h3>
              <ul className="flex flex-col gap-2">
                {TRENES.map((t) => {
                  const f: Favorito = { id: `tren-${t}`, tipo: "tren", linea: t };
                  const marcado = elegidos.some((x) => x.id === f.id);
                  return (
                    <Opcion
                      key={t}
                      marcado={marcado}
                      bloqueado={lleno && !marcado}
                      onClick={() => alternar(f)}
                    >
                      <IconoTren className="h-6 w-6 shrink-0 text-gray-300" />
                      {t}
                    </Opcion>
                  );
                })}
              </ul>
            </>
          )}

          {pestania === "colectivo" && (
            <>
              {colectivos.length > 0 && (
                <ul className="mb-4 flex flex-col gap-2">
                  {colectivos.map((f) => (
                    <li
                      key={f.id}
                      className="flex min-h-[52px] items-center gap-3 rounded-xl border border-emerald-400 bg-emerald-900/40 pl-3"
                    >
                      <IconoColectivo className="h-6 w-6 shrink-0 text-gray-300" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{nombreFavorito(f)}</span>
                        {f.tipo === "colectivo" && (
                          <span className="block truncate text-sm text-gray-300">
                            {f.parada}
                          </span>
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => quitar(f.id)}
                        aria-label={`Quitar ${nombreFavorito(f)}`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-gray-300 hover:bg-tinta/10"
                      >
                        <IconoCruz className="h-5 w-5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <Pasos paso={paso} />

              <p className="mt-4 text-sm text-gray-400">Paso {paso} de 3</p>

              {paso === 1 && (
                <>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      buscar(numero);
                    }}
                  >
                    <label htmlFor="viaje-numero" className="mb-2 block text-lg font-bold">
                      Número de línea
                    </label>
                    <div className="flex gap-2">
                      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-gray-600 bg-gray-900 px-3 focus-within:border-emerald-400">
                        <IconoColectivo className="h-6 w-6 shrink-0 text-gray-400" />
                        <input
                          id="viaje-numero"
                          value={numero}
                          onChange={(e) => {
                            setNumero(e.target.value.replace(/[^0-9]/g, "").slice(0, 3));
                            setError("");
                          }}
                          inputMode="numeric"
                          placeholder="Ej. 60"
                          disabled={lleno}
                          aria-invalid={!!error}
                          aria-describedby="viaje-ayuda"
                          className="h-12 min-w-0 flex-1 bg-transparent text-base text-tinta placeholder-gray-500 outline-none"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={lleno || !numero || buscando}
                        className="h-12 shrink-0 rounded-xl bg-emerald-400 px-4 text-base font-bold text-gray-900 hover:bg-emerald-300 disabled:opacity-40"
                      >
                        Seguir
                      </button>
                    </div>
                  </form>
                  <p
                    id="viaje-ayuda"
                    role={error ? "alert" : undefined}
                    className={`mt-2 text-sm ${error ? "font-semibold text-red-300" : "text-gray-400"}`}
                  >
                    {lleno
                      ? `Ya elegiste ${MAX_FAVORITOS} en total. Quitá uno para sumar otro.`
                      : error || "Escribí el número o elegí una línea."}
                  </p>

                  <h4 className="mb-2 mt-4 text-base font-bold">Líneas frecuentes</h4>
                  <div className="flex flex-wrap gap-2">
                    {COLECTIVOS_FRECUENTES.map((n) => (
                      <button
                        key={n}
                        type="button"
                        disabled={lleno || buscando}
                        onClick={() => buscar(n)}
                        className="h-11 min-w-[56px] rounded-xl border border-gray-600 bg-gray-900/60 px-3 text-base font-bold tabular-nums hover:bg-gray-700 disabled:opacity-40"
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {paso === 2 && (
                <>
                  <h4 className="mb-2 text-lg font-bold">Colectivo {linea}: ¿para qué lado?</h4>
                  <ul className="flex flex-col gap-2">
                    {ramales.map((r) => (
                      <li key={r}>
                        <button
                          type="button"
                          onClick={() => {
                            setRamal(r);
                            setPaso(3);
                          }}
                          className="flex min-h-[52px] w-full items-center rounded-xl border border-gray-600 bg-gray-900/60 px-3 text-left text-base hover:bg-gray-700/60"
                        >
                          {r}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {paso === 3 && (
                <>
                  <h4 className="mb-2 text-lg font-bold">¿En qué parada lo tomás?</h4>
                  <p className="mb-2 text-sm text-gray-400">
                    Colectivo {linea} · {ramal}
                  </p>
                  <ul className="flex flex-col gap-2">
                    {paradas.map((p) => (
                      <li key={p}>
                        <button
                          type="button"
                          onClick={() => elegirParada(p)}
                          className="flex min-h-[52px] w-full items-center rounded-xl border border-gray-600 bg-gray-900/60 px-3 text-left text-base hover:bg-gray-700/60"
                        >
                          {p}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </>
          )}
        </div>

        <div className="border-t border-gray-700 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3">
          <p className="mb-2 text-center text-sm text-gray-300" aria-live="polite">
            {lleno
              ? `Llegaste a ${MAX_FAVORITOS} en total. Quitá uno para sumar otro.`
              : `${elegidos.length} de ${MAX_FAVORITOS} elegidos en total`}
          </p>
          <button
            type="button"
            disabled={!cambio}
            onClick={() => onGuardar(elegidos)}
            className="h-12 w-full rounded-xl bg-emerald-400 text-lg font-bold text-gray-900 hover:bg-emerald-300 disabled:bg-gray-600 disabled:text-gray-400"
          >
            Guardar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};
