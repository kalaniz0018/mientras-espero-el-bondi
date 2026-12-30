import React, { useState } from "react";
import { Pantallas } from "../UI/Pantallas";
import { PRIMARIO, SECUNDARIO } from "../UI/botones";
import type { Precios } from "../../services/indec";
import { Calculadora, PantallaDato, Productos, Regiones, Rubros } from "./Piezas";
import type { Tema } from "./temas";

const pantallasDe = (tema: Tema, precios: Precios | null): React.ReactNode[] => {
  const dato = (i: number) => (
    <PantallaDato dato={tema.datos[i]} pie={`${tema.periodo} · ${tema.cobertura}`} />
  );
  if (tema.id !== "precios" || !precios) return tema.datos.map((_, i) => dato(i));
  return [
    dato(0),
    dato(1),
    dato(2),
    <Rubros precios={precios} />,
    <Regiones precios={precios} />,
    ...(precios.productos ? [<Productos productos={precios.productos} />] : []),
    <Calculadora indices={precios.indices} />,
  ];
};

export const VerMas: React.FC<{
  tema: Tema;
  siguiente: Tema;
  precios: Precios | null;
  onTema: (id: string) => void;
  onCerrar: () => void;
}> = ({ tema, siguiente, precios, onTema, onCerrar }) => {
  const [i, setI] = useState(0);
  const pantallas = pantallasDe(tema, precios);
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
      etiqueta={`Datos del INDEC: ${tema.nombre}`}
      titulo={`${tema.nombre} · ${i + 1} de ${total}`}
      progreso={(i + 1) / total}
      clave={`${tema.id}-${i}`}
      onAvanzar={avanzar}
      onVolver={volver}
      onCerrar={onCerrar}
      pie={
        <>
          <p className="mb-3 text-center text-sm text-gray-300">Fuente: INDEC</p>
          {ultima ? (
            <div className="flex flex-col gap-3">
              <button type="button" onClick={seguir} className={PRIMARIO}>
                Seguir con {siguiente.nombre}
              </button>
              <button type="button" onClick={onCerrar} className={SECUNDARIO}>
                Listo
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
      {pantallas[i]}
    </Pantallas>
  );
};
