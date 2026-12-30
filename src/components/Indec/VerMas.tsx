import React, { useState } from "react";
import { Pantallas } from "../UI/Pantallas";
import { PRIMARIO, SECUNDARIO } from "../UI/botones";
import type { DatosIndec } from "../../services/indec";
import { Calculadora, PantallaDato, Regiones, Rubros, SubenYBajan } from "./Piezas";
import type { Tema } from "./tipos";

type Pantalla = { contenido: React.ReactNode; fuente: string };

const pantallasDe = (tema: Tema, { precios, informes }: DatosIndec): Pantalla[] => {
  const datos = tema.datos.map((d) => ({
    fuente: d.fuente ?? tema.fuente,
    contenido: (
      <PantallaDato dato={d} pie={`${d.periodo ?? tema.periodo} · ${d.cobertura ?? tema.cobertura}`} />
    ),
  }));
  const extra = (contenido: React.ReactNode): Pantalla => ({ contenido, fuente: tema.fuente });

  if (tema.id === "economia")
    return [
      ...datos,
      extra(
        <SubenYBajan
          titulo="Qué creció más y qué cayó más"
          suben={{ titulo: "▲ Más crecieron", tono: "mejor", filas: informes.actividad.suben }}
          bajan={{ titulo: "▼ Más cayeron", tono: "peor", filas: informes.actividad.bajan }}
          pie={`${tema.periodo}, contra el mismo mes del año anterior`}
        />,
      ),
    ];

  if (tema.id !== "precios") return datos;
  // Los rubros sueltos de la card acá se ven todos juntos.
  return [
    ...datos.slice(0, 3),
    extra(<Rubros precios={precios} />),
    extra(<Regiones precios={precios} />),
    ...(precios.productos
      ? [
          extra(
            <SubenYBajan
              titulo="Los productos que más cambiaron"
              suben={{ titulo: "▲ Más caros", tono: "peor", filas: precios.productos.suben }}
              bajan={{ titulo: "▼ Más baratos", tono: "mejor", filas: precios.productos.bajan }}
              pie="Precios promedio en Gran Buenos Aires"
            />,
          ),
        ]
      : []),
    extra(<Calculadora indices={precios.indices} />),
  ];
};

export const VerMas: React.FC<{
  tema: Tema;
  siguiente: Tema;
  datos: DatosIndec;
  onTema: (id: string) => void;
  onCerrar: () => void;
}> = ({ tema, siguiente, datos, onTema, onCerrar }) => {
  const [i, setI] = useState(0);
  const pantallas = pantallasDe(tema, datos);
  const total = pantallas.length;
  const ultima = i === total - 1;

  const seguir = () => {
    setI(0);
    onTema(siguiente.id);
  };
  const avanzar = () => setI((n) => Math.min(total - 1, n + 1));
  const volver = () => setI((n) => Math.max(0, n - 1));

  return (
    <Pantallas
      etiqueta={`Datos del país: ${tema.nombre}`}
      titulo={`${tema.nombre} · ${i + 1} de ${total}`}
      progreso={(i + 1) / total}
      clave={`${tema.id}-${i}`}
      onAvanzar={avanzar}
      onVolver={volver}
      onCerrar={onCerrar}
      pie={
        <>
          <p className="mb-2 text-center text-sm text-gray-300">Fuente: {pantallas[i].fuente}</p>
          {ultima ? (
            <div className="flex gap-3">
              <button type="button" onClick={onCerrar} className={SECUNDARIO}>
                Listo
              </button>
              <button type="button" onClick={seguir} className={`flex-1 ${PRIMARIO}`}>
                Seguir con {siguiente.nombre}
              </button>
            </div>
          ) : (
            <div className="flex gap-3">
              {i > 0 && (
                <button type="button" onClick={volver} className={SECUNDARIO}>
                  Anterior
                </button>
              )}
              <button type="button" onClick={avanzar} className={`flex-1 ${PRIMARIO}`}>
                Siguiente
              </button>
            </div>
          )}
        </>
      }
    >
      {pantallas[i].contenido}
    </Pantallas>
  );
};
