import { useEffect, useState } from "react";
import { Card } from "../UI/Card";
import { ChipScroller } from "../UI/ChipScroller";
import { Panel } from "../UI/Panel";
import {
  MAX_FILAS, actualizado, logos, categorias, fechaCorta, filtrarHoy, hoyEnArgentina, porComercio, primeraFecha, traerPromos,
  type Descuento, type GrupoOfertas, type ItemOferta, type Promos,
} from "./promociones";
import "./Descuentos.css";

const resultados = (n: number) => n + (n === 1 ? " resultado" : " resultados");

const AVISO = "Promociones vigentes según cada comercio y MODO. Consultá las condiciones antes de comprar.";

function Inicial({ nombre }: { nombre: string }) {
  const [fallo, setFallo] = useState(false);
  const logo = logos[nombre];
  if (logo && !fallo) {
    return (
      <span className="descuentos-inicial descuentos-logo" aria-hidden="true">
        <img src={import.meta.env.BASE_URL + "descuentos/" + logo} alt="" draggable={false} onError={() => setFallo(true)} />
      </span>
    );
  }
  return <span className="descuentos-inicial" aria-hidden="true">{nombre[0]}</span>;
}

function FilaDescuento({ promo, leida, agrupada }: { promo: Descuento; leida: string; agrupada?: boolean }) {
  const [abierto, abrir] = useState(false);
  const detalle = [promo.detalle, promo.hasta && "Hasta " + fechaCorta(promo.hasta)].filter(Boolean).join(" · ");
  return (
    <li className={"descuentos-item" + (promo.parcial ? " descuentos-parcial" : "")}>
      {!agrupada && <Inicial nombre={promo.comercio} />}
      <div className="min-w-0 flex-1">
        {!agrupada && <p className="font-semibold leading-tight">{promo.comercio}</p>}
        <p className="text-sm leading-snug text-gray-300">{detalle}</p>
        <p className="mt-0.5 text-xs text-gray-400">Fuente: {promo.fuente} · {leida}</p>
        {promo.parcial && (
          <button type="button" className="descuentos-ver" aria-expanded={abierto} onClick={() => abrir(!abierto)}>
            Ver detalle <span aria-hidden="true">ⓘ</span>
          </button>
        )}
        {promo.parcial && abierto && (
          <p className="descuentos-globito" role="note">
            Promoción informada por {promo.fuente}. Banco, días y tope pueden variar.{" "}
            <a href={promo.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-emerald-300 underline">
              Ver en {promo.fuente}
            </a>
          </p>
        )}
      </div>
      <p className="descuentos-porcentaje" aria-label={promo.porcentaje + "% de " + promo.tipo}>{promo.porcentaje}%</p>
    </li>
  );
}

const resumenProductos = (items: ItemOferta[], cuantos = 2) => {
  const nombres = items.slice(0, cuantos).map(i => i.producto).join(" · ");
  const resto = items.length - cuantos;
  return resto > 0 ? nombres + " y " + resto + " más" : nombres;
};

function FilaGrupo({ grupo, leida }: { grupo: GrupoOfertas; leida: string }) {
  const hasta = primeraFecha(grupo.items);
  return (
    <li className="descuentos-item">
      <Inicial nombre={grupo.comercio} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-tight">{grupo.comercio}</p>
        <p className="text-sm leading-snug text-gray-300">{resumenProductos(grupo.items)}</p>
        <p className="mt-0.5 text-xs text-gray-400">
          {hasta && "Hasta " + fechaCorta(hasta) + " · "}Fuente: {grupo.fuente} · {leida}
        </p>
      </div>
      <p className="descuentos-sello">{grupo.items[0].oferta}</p>
    </li>
  );
}

function ItemSuelto({ item }: { item: ItemOferta }) {
  const extras = [...item.extras, item.hasta && "Hasta " + fechaCorta(item.hasta)].filter(Boolean).join(" · ");
  return (
    <li className="descuentos-item">
      <div className="min-w-0 flex-1">
        <p className="leading-tight">{item.producto}</p>
        {extras && <p className="text-xs text-gray-400">{extras}</p>}
      </div>
      <p className="descuentos-sello">{item.oferta}</p>
    </li>
  );
}

// "Ver todas" de ofertas: una solapa por empresa.
function OfertasPorEmpresa({ ofertas, leida }: { ofertas: GrupoOfertas[]; leida: string }) {
  const empresas = [...new Set(ofertas.map(g => g.comercio))];
  const [elegida, elegir] = useState(empresas[0]);
  const actual = empresas.includes(elegida) ? elegida : empresas[0];

  return (
    <div className="descuentos">
      <div className="sticky -top-1 z-10 bg-gray-800 py-2">
        <ChipScroller label="Empresas" className="">
          {empresas.map(nombre => (
            <button key={nombre} type="button" aria-pressed={actual === nombre} onClick={() => elegir(nombre)}
              className="min-h-[44px] shrink-0 snap-start whitespace-nowrap rounded-full border border-gray-600 px-4 text-sm text-gray-300 transition aria-pressed:border-emerald-400 aria-pressed:bg-emerald-400/10 aria-pressed:text-emerald-200">
              {nombre}
            </button>
          ))}
        </ChipScroller>
      </div>
      {ofertas.filter(g => g.comercio === actual).map(g => (
        <section key={g.id} className="mb-4">
          <ul className="descuentos-lista">
            {g.items.map(i => <ItemSuelto key={i.oferta + i.producto} item={i} />)}
          </ul>
          <p className="text-xs text-gray-400">Fuente: {g.fuente} · {leida}</p>
        </section>
      ))}
    </div>
  );
}

function Contenido({ promos, hoy }: { promos: Promos; hoy: string }) {
  const [pestana, elegirPestana] = useState<"descuentos" | "ofertas">("descuentos");
  const [categoria, elegir] = useState(categorias[0]);
  const [todas, verTodas] = useState(false);
  const { descuentos, ofertas } = filtrarHoy(promos, hoy);
  const leida = fechaCorta(hoyEnArgentina(new Date(promos.generado)));
  const lista = categoria === "Todos" ? descuentos : descuentos.filter(d => d.categoria === categoria);
  const grupos = porComercio(lista);
  const totalOfertas = ofertas.reduce((n, g) => n + g.items.length, 0);
  const hayMasOfertas = ofertas.length > MAX_FILAS || ofertas.some(g => g.items.length > 2);

  return (
    <>
      <div className="descuentos-pestanas" role="tablist" aria-label="Tipo de promoción">
        <button type="button" role="tab" aria-selected={pestana === "descuentos"} onClick={() => elegirPestana("descuentos")}>
          Descuentos
        </button>
        <button type="button" role="tab" aria-selected={pestana === "ofertas"} onClick={() => elegirPestana("ofertas")}>
          Ofertas
        </button>
      </div>

      {pestana === "descuentos" ? (
        <div role="tabpanel">
          <ChipScroller label="Categorías de descuentos" className="mt-3">
            {categorias.map(nombre => (
              <button key={nombre} type="button" aria-pressed={categoria === nombre} onClick={() => elegir(nombre)}
                className="min-h-[44px] shrink-0 snap-start whitespace-nowrap rounded-full border border-gray-600 px-4 text-sm text-gray-300 transition aria-pressed:border-emerald-400 aria-pressed:bg-emerald-400/10 aria-pressed:text-emerald-200">
                {nombre}
              </button>
            ))}
          </ChipScroller>
          {lista.length ? (
            <ul className="descuentos-lista">
              {grupos.slice(0, MAX_FILAS).map(([p]) => <FilaDescuento key={p.id} promo={p} leida={leida} />)}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-gray-300" role="status">Por ahora no hay promos de {categoria}.</p>
          )}
          {lista.length > Math.min(grupos.length, MAX_FILAS) && (
            <button type="button" className="descuentos-todas" aria-haspopup="dialog" onClick={() => verTodas(true)}>
              Ver todas ({lista.length})
            </button>
          )}
          {todas && (
            <Panel titulo={categoria === "Todos" ? "Descuentos" : categoria} subtitulo={resultados(lista.length)} onCerrar={() => verTodas(false)}>
              <div className="descuentos">
                {grupos.map(grupo => (
                  <section key={grupo[0].comercio} className="mb-4">
                    <h4 className="flex items-center gap-2 font-semibold"><Inicial nombre={grupo[0].comercio} />{grupo[0].comercio}</h4>
                    <ul className="descuentos-lista">
                      {grupo.map(p => <FilaDescuento key={p.id} promo={p} leida={leida} agrupada />)}
                    </ul>
                  </section>
                ))}
              </div>
            </Panel>
          )}
        </div>
      ) : (
        <div role="tabpanel">
          {ofertas.length ? (
            <ul className="descuentos-lista">
              {ofertas.slice(0, MAX_FILAS).map(g => <FilaGrupo key={g.id} grupo={g} leida={leida} />)}
            </ul>
          ) : (
            <p className="py-6 text-center text-sm text-gray-300" role="status">Por ahora no hay ofertas.</p>
          )}
          {hayMasOfertas && (
            <button type="button" className="descuentos-todas" aria-haspopup="dialog" onClick={() => verTodas(true)}>
              Ver todas ({totalOfertas})
            </button>
          )}
          {todas && (
            <Panel titulo="Ofertas" subtitulo={resultados(totalOfertas)} onCerrar={() => verTodas(false)}>
              <OfertasPorEmpresa ofertas={ofertas} leida={leida} />
            </Panel>
          )}
        </div>
      )}
    </>
  );
}

export function Descuentos({ className = "" }: { className?: string }) {
  const [hoy, setHoy] = useState(hoyEnArgentina);
  const [promos, setPromos] = useState<Promos | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    traerPromos(control.signal)
      .then(datos => setPromos(datos))
      .catch(() => { if (!control.signal.aborted) setError(true); });
    return () => control.abort();
  }, []);

  useEffect(() => {
    const actualizar = () => setHoy(hoyEnArgentina());
    const medianoche = Date.parse(hoy + "T00:00:00-03:00") + 86400000;
    const timer = window.setTimeout(actualizar, Math.max(0, medianoche - Date.now() + 50));
    document.addEventListener("visibilitychange", actualizar);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", actualizar);
    };
  }, [hoy]);

  const sinFuentes = promos && promos.fuentes.every(f => !f.ok);

  return (
    <section className={"descuentos " + className} aria-label="Descuentos">
      <Card title="Descuentos" icon="🛒"
        accion={promos && !sinFuentes ? <span className="text-xs text-gray-400">{actualizado(promos.generado, hoy)}</span> : undefined}>
        {promos && !sinFuentes ? (
          <Contenido promos={promos} hoy={hoy} />
        ) : (
          <p className="py-6 text-center text-sm text-gray-300" role="status">
            {error || sinFuentes ? "No pudimos traer las promos. Probá más tarde." : "Buscando promos…"}
          </p>
        )}
        <p className="mt-3 text-xs leading-snug text-gray-400">{AVISO}</p>
      </Card>
    </section>
  );
}
