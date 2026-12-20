import { Encuentro } from "./Partido";
import { Desplegable, Escudo, ListaEventos, SinEventos } from "./Comun";
import { ordenar, textoAccesible, type DatosDeporte, type Evento } from "./datosDeportes";

function Cuartos({ evento }: { evento: Evento }) {
  const columnas = Math.max(...evento.participantes.map((p) => p.parciales?.length ?? 0));
  if (!columnas) return <p className="mt-2 text-sm text-gray-400">Todavía sin tanteador por cuarto.</p>;
  const nombre = (i: number) => (i < 4 ? String(i + 1) : "S" + (i - 3));
  return (
    <table className="mt-2 w-full rounded-lg bg-gray-900/50 text-sm tabular-nums">
      <caption className="sr-only">Puntos por cuarto</caption>
      <thead>
        <tr className="text-xs text-gray-400">
          <th scope="col" className="px-2 py-1.5 text-left font-normal">Equipo</th>
          {Array.from({ length: columnas }, (_, i) => (
            <th key={i} scope="col" className="px-1 py-1.5 text-center font-normal">{nombre(i)}</th>
          ))}
          <th scope="col" className="px-2 py-1.5 text-right font-normal">Total</th>
        </tr>
      </thead>
      <tbody>
        {evento.participantes.map((p) => (
          <tr key={p.id}>
            <th scope="row" className="max-w-[6rem] truncate px-2 py-1.5 text-left font-semibold">
              <span className="flex items-center gap-1.5">
                <Escudo equipo={p} chico />
                <span className="truncate">{p.corto}</span>
              </span>
            </th>
            {Array.from({ length: columnas }, (_, i) => (
              <td key={i} className="px-1 py-1.5 text-center text-gray-300">{p.parciales?.[i] ?? "-"}</td>
            ))}
            <td className="px-2 py-1.5 text-right font-bold">{p.marcador ?? "-"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function Basquet({ datos, ahora }: { datos: DatosDeporte; ahora: number }) {
  const nombre = (id: string) => datos.competencias.find((c) => c.id === id)?.nombre ?? id;
  const eventos = ordenar(datos.eventos.filter((e) => e.participantes.length === 2), ahora);
  const conPartidos = new Set(eventos.map((e) => e.competencia));
  const sinPartidos = datos.competencias.filter((c) => c.ok && !conPartidos.has(c.id) && (c.id === "nba" || c.id === "ln" || !eventos.length));
  return (
    <>
      <ListaEventos
        grupo={(e) => nombre(e.competencia)}
        eventos={eventos}
        titulo="Básquet"
        subtitulo={`${eventos.length} partidos · tocá uno para ver los cuartos`}
        fuente={datos.fuente.nombre}
        fila={(e) => <Encuentro evento={e} liga="" generado={datos.generado} ahora={ahora} />}
        filaPanel={(e) => {
          const contenido = <Encuentro evento={e} liga="" generado={datos.generado} ahora={ahora} />;
          if (!e.participantes.some((p) => p.parciales?.length)) return <div className="px-2 py-2">{contenido}</div>;
          return (
            <Desplegable etiqueta="cuartos" resumen={textoAccesible(e, nombre(e.competencia), ahora)} detalle={<Cuartos evento={e} />}>
              {contenido}
            </Desplegable>
          );
        }}
      />
      <SinEventos competencias={sinPartidos} que="partidos" plegado={eventos.length > 0} />
    </>
  );
}
