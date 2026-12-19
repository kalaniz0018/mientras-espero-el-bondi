import { Encuentro, Goles } from "./Partido";
import { Desplegable, ListaEventos, SinEventos } from "./Comun";
import { LIGAS_FUTBOL, eventosFutbol, fechaCorta, ordenar, textoAccesible, type DatosDeporte } from "./datosDeportes";
import { useLigas } from "../../hooks/useLigas";

export function Futbol({ datos, ahora }: { datos: DatosDeporte; ahora: number }) {
  const { elegidas } = useLigas();
  const nombreLiga = (id: string) => LIGAS_FUTBOL.find((l) => l.id === id)?.nombre ?? datos.competencias.find((c) => c.id === id)?.nombre ?? id;
  const eventos = ordenar(eventosFutbol(datos, elegidas), ahora);
  const conPartidos = new Set(eventos.map((e) => e.competencia));
  const sinPartidos = datos.competencias.filter((c) => c.ok && elegidas.includes(c.id) && !conPartidos.has(c.id));
  const caidas = datos.competencias.filter((c) => !c.ok && elegidas.includes(c.id));

  if (elegidas.length === 0) {
    return <p className="py-6 text-center text-sm text-gray-300" role="status">Elegí tus ligas en Configuración.</p>;
  }

  return (
    <>
      <ListaEventos
        eventos={eventos}
        titulo="Fútbol"
        subtitulo={`${eventos.length} partidos · tocá uno para ver los goles`}
        fuente={datos.fuente.nombre}
        fila={(e) => <Encuentro evento={e} liga={nombreLiga(e.competencia)} generado={datos.generado} ahora={ahora} />}
        filaPanel={(e) => {
          const contenido = <Encuentro evento={e} liga={nombreLiga(e.competencia)} generado={datos.generado} ahora={ahora} />;
          if (e.estado !== "en_juego" && e.estado !== "terminado") return <div className="px-2 py-2">{contenido}</div>;
          return (
            <Desplegable etiqueta="goles" resumen={textoAccesible(e, nombreLiga(e.competencia), ahora)} detalle={<Goles evento={e} />}>
              {contenido}
            </Desplegable>
          );
        }}
      />
      {!eventos.length && !sinPartidos.length && (
        <p className="py-6 text-center text-sm text-gray-300" role="status">
          No hay partidos de tus ligas entre el {fechaCorta(datos.desde)} y el {fechaCorta(datos.hasta)}.
        </p>
      )}
      <SinEventos competencias={sinPartidos} que="partidos" plegado={eventos.length > 0} />
      {caidas.length > 0 && (
        <p className="mt-3 text-xs leading-snug text-amber-200/80" role="status">
          Ahora no pudimos traer: {caidas.map((c) => nombreLiga(c.id)).join(", ")}.
        </p>
      )}
    </>
  );
}
