import { useEffect, useRef, useState } from "react";
import datos from "../../data/descuentos.json";
import { Card } from "../UI/Card";
import { ChipScroller } from "../UI/ChipScroller";
import { Panel } from "./Panel";
import {
  categorias, coincide, compraParaTope, fechaCorta, guardarPreferencias, hoyEnArgentina,
  leerPreferencias, medioDePago, pesos, sinFiltros, textoDias, vigente,
  type Preferencias, type Promocion,
} from "./promociones";
import "./Descuentos.css";

const catalogo: Promocion[] = datos;
const medios = [...new Set(catalogo.map(medioDePago))].sort();
const zonas = [...new Set(catalogo.flatMap(p => p.zonas))].sort();

const iconos = {
  filtros: "M3 7h4m4 0h10M3 17h10m4 0h4M7 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0m6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  calculo: "M5 2h14v20H5zM8 7h8m-8 5h.1m3.9 0h.1m3.9 0h.1M8 17h.1m3.9 0h.1m3.9 0h.1",
  enlace: "M14 3h7v7m-9 2 9-9m-12 2H3v16h16v-6",
  verificado: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6",
};

function Icono({ nombre }: { nombre: keyof typeof iconos }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconos[nombre]} />
    </svg>
  );
}

function Marca({ promo }: { promo: Promocion }) {
  const [fallo, setFallo] = useState(false);
  return (
    <span className="descuentos-marca">
      {promo.logo && !fallo ? (
        <img src={import.meta.env.BASE_URL + "descuentos/" + promo.logo}
          alt="" draggable={false} onError={() => setFallo(true)} />
      ) : <span aria-hidden="true">{promo.comercio[0]}</span>}
      <span>{promo.comercio}</span>
    </span>
  );
}

function Detalle({ promo, cerrar }: { promo: Promocion; cerrar: () => void }) {
  const compra = compraParaTope(promo);
  const reintegro = promo.tipo === "reintegro";
  const campos = [
    ["Medio de pago", medioDePago(promo)],
    [promo.tope ? "Tope " + promo.periodo : "Tope", promo.tope ? pesos(promo.tope) : promo.periodo],
    ["Días", textoDias(promo.dias)],
    ["Válido hasta", fechaCorta(promo.hasta)],
  ];
  return (
    <Panel cerrar={cerrar} titulo={<Marca promo={promo} />}>
      <p className="mb-4 text-2xl font-extrabold text-emerald-400">{promo.porcentaje}% de {promo.tipo}</p>
      <dl className="grid grid-cols-2 gap-2">
        {campos.map(([nombre, valor]) => (
          <div key={nombre} className="rounded-xl bg-white/5 p-3 text-sm">
            <dt className="mb-1 text-gray-300">{nombre}</dt>
            <dd className="font-semibold">{valor}</dd>
          </div>
        ))}
      </dl>
      {compra && promo.tope ? (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-emerald-400">
          <Icono nombre="calculo" />
          <p className="flex-1 text-sm font-semibold text-white">
            Con una compra de <strong className="text-emerald-400">{pesos(compra)}</strong>{" "}
            {reintegro ? "recibís" : "ahorrás"} <strong className="text-emerald-400">{pesos(promo.tope)}</strong>
            {reintegro && " de reintegro"}.
            <span className="block text-xs font-normal text-gray-300">Si tenés todo el tope disponible.</span>
          </p>
        </div>
      ) : null}
      <p className="mt-3 text-sm text-gray-200">{promo.condiciones[0]}</p>
      <details className="text-sm">
        <summary className="cursor-pointer py-3 font-semibold text-emerald-400">Ver condiciones</summary>
        {promo.condiciones.slice(1).map(texto => <p className="mb-2" key={texto}>{texto}</p>)}
        <p className="mb-2">Zona: {promo.zonas.join(", ") || "Argentina"}. Consultá puntos adheridos.</p>
      </details>
      <div className="mb-4 flex items-center gap-2 text-sm text-gray-300">
        <Icono nombre="verificado" /> Verificado el {fechaCorta(promo.verificada)}
      </div>
      <a className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-emerald-400 font-bold text-gray-950 hover:bg-emerald-300"
        href={promo.url} target="_blank" rel="noopener noreferrer">
        Ver promoción oficial <Icono nombre="enlace" />
      </a>
    </Panel>
  );
}

type PropsFiltros = {
  valor: Preferencias;
  guardar: (valor: Preferencias) => void;
  cerrar: () => void;
};

function Filtros({ valor, guardar, cerrar }: PropsFiltros) {
  const [borrador, cambiar] = useState(valor);
  const opciones = [...new Set([...medios, ...valor.medios])];
  return (
    <Panel cerrar={cerrar} titulo="Mis medios">
      <label className="mt-2 block text-sm">Ubicación
        <select className="mt-1 block min-h-11 w-full rounded-lg bg-gray-700 px-3 text-base"
          value={borrador.zona} onChange={e => cambiar({ ...borrador, zona: e.target.value })}>
          <option value="">Todas las zonas</option>
          {zonas.map(zona => <option key={zona}>{zona}</option>)}
        </select>
      </label>
      <p className="my-3 text-sm text-gray-300">Elegí tus medios de pago y beneficios. Si no marcás ninguno, ves todos.</p>
      {opciones.map(medio => (
        <label key={medio} className="flex min-h-11 cursor-pointer items-center gap-3 border-t border-white/10 py-1 text-sm">
          <input type="checkbox" className="h-5 w-5 shrink-0 accent-emerald-400"
            checked={borrador.medios.includes(medio)}
            onChange={e => cambiar({ ...borrador, medios: e.target.checked
              ? [...borrador.medios, medio] : borrador.medios.filter(m => m !== medio) })} />
          {medio}
        </label>
      ))}
      <div className="sticky bottom-0 flex gap-3 bg-gray-800 py-2">
        <button type="button" className="min-h-11 text-sm text-emerald-400" onClick={() => cambiar(sinFiltros)}>Limpiar filtros</button>
        <button type="button" className="min-h-11 flex-1 rounded-xl bg-emerald-400 font-bold text-gray-950"
          onClick={() => guardar(borrador)}>Guardar cambios</button>
      </div>
    </Panel>
  );
}

function Carrusel({ promos, abrir }: { promos: Promocion[]; abrir: (id: string) => void }) {
  const fila = useRef<HTMLDivElement>(null);
  const [pagina, ir] = useState(0);
  const [puntos, setPuntos] = useState<number[]>([]);

  useEffect(() => {
    const el = fila.current!;
    const actualizar = () => {
      const maximo = el.scrollWidth - el.clientWidth;
      const posiciones = Array.from(el.children, tarjeta =>
        Math.min(maximo, (tarjeta as HTMLElement).offsetLeft));
      setPuntos([...new Set(posiciones)]);
    };
    const observador = new ResizeObserver(actualizar);
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  return (
    <>
      <div ref={fila} className="descuentos-fila" role="group" aria-label="Promociones"
        onScroll={e => {
          const x = e.currentTarget.scrollLeft;
          ir(puntos.reduce((mejor, punto, i) => Math.abs(punto - x) < Math.abs(puntos[mejor] - x) ? i : mejor, 0));
        }}>
        {promos.map(p => (
          <button type="button" className="descuentos-tarjeta" key={p.id} aria-haspopup="dialog" onClick={() => abrir(p.id)}>
            <Marca promo={p} />
            <span className="descuentos-beneficio"><strong>{p.porcentaje}%</strong>de {p.tipo}</span>
            <b>{p.entidad}</b>
            <span className="text-gray-200">{p.medio}</span>
            <span className="descuentos-tope">{p.tope ? "Tope " + pesos(p.tope) : p.periodo === "Sin tope" ? p.periodo : "Consultar tope"}</span>
          </button>
        ))}
      </div>
      {puntos.length > 1 && (
        <div className="descuentos-puntos">
          {puntos.map((left, i) => (
            <button type="button" key={left} aria-label={"Ver grupo " + (i + 1)}
              aria-current={pagina === i} onClick={() => fila.current?.scrollTo({ left })} />
          ))}
        </div>
      )}
    </>
  );
}

export function Descuentos({ className = "" }: { className?: string }) {
  const [fecha, setFecha] = useState(hoyEnArgentina);
  const [preferencias, setPreferencias] = useState(leerPreferencias);
  const [categoria, elegir] = useState("");
  const [abierta, abrir] = useState("");
  const [filtros, mostrarFiltros] = useState(false);
  const [temporal, setTemporal] = useState(false);

  useEffect(() => {
    const actualizar = () => setFecha(hoyEnArgentina());
    const medianoche = Date.parse(fecha + "T00:00:00-03:00") + 86400000;
    const timer = window.setTimeout(actualizar, Math.max(0, medianoche - Date.now() + 50));
    document.addEventListener("visibilitychange", actualizar);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", actualizar);
    };
  }, [fecha]);

  const hoy = catalogo.filter(p => vigente(p, fecha));
  const visibles = hoy.filter(p => coincide(p, preferencias));
  const seleccion = categoria || visibles[0]?.categoria || categorias[0];
  const promos = visibles.filter(p => p.categoria === seleccion);
  const detalle = promos.find(p => p.id === abierta);
  const filtrado = preferencias.medios.length > 0 || !!preferencias.zona;
  const ocultas = hoy.some(p => p.categoria === seleccion);
  const guardar = (valor: Preferencias) => {
    setPreferencias(valor);
    setTemporal(!guardarPreferencias(valor));
    mostrarFiltros(false);
    elegir(seleccion);
  };

  return (
    <section className={"descuentos " + className} aria-label="Descuentos de hoy">
      <Card title="Descuentos de hoy" icon="🛒">
        <button type="button" onClick={() => mostrarFiltros(true)} aria-haspopup="dialog"
          className="descuentos-medios -my-2 ml-auto flex min-h-11 items-center gap-1 text-sm font-semibold text-emerald-300">
          <Icono nombre="filtros" />Mis medios{filtrado && <span aria-label="Filtros activos" className="text-xs">●</span>}
        </button>
        <div className="mt-2 w-full min-w-0">
          <ChipScroller label="Categorías de descuentos" className="descuentos-categorias mt-0">
            {categorias.map(nombre => (
              <button key={nombre} type="button" aria-pressed={seleccion === nombre} onClick={() => elegir(nombre)}
                className="min-h-[44px] shrink-0 snap-start rounded-full border border-gray-600 px-4 text-sm text-gray-300 transition aria-pressed:border-emerald-400 aria-pressed:bg-emerald-400/10 aria-pressed:text-emerald-200">
                {nombre}
              </button>
            ))}
          </ChipScroller>
          {temporal && <p role="status" className="p-2 text-xs">Los filtros se aplicaron solo para esta visita.</p>}
          {promos.length ? (
            <Carrusel key={promos.map(p => p.id).join(",")} promos={promos} abrir={abrir} />
          ) : (
            <div className="p-4 text-center text-sm text-gray-300" role="status">
              {ocultas ? "No hay promos con estos filtros." : "Hoy no hay promos verificadas en " + seleccion + "."}
              {ocultas && <button type="button" className="mx-auto block min-h-11 text-emerald-400" onClick={() => guardar(sinFiltros)}>Limpiar filtros</button>}
            </div>
          )}
        </div>
      </Card>
      {filtros && <Filtros valor={preferencias} guardar={guardar} cerrar={() => mostrarFiltros(false)} />}
      {detalle && <Detalle promo={detalle} cerrar={() => abrir("")} />}
    </section>
  );
}
