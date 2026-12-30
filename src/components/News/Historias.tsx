// Las noticias de a una: pantalla completa, sin avance automático.
import React, { useEffect, useRef, useState } from "react";
import { Pantallas } from "../UI/Pantallas";
import { PRIMARIO, SECUNDARIO } from "../UI/botones";
import type { Story } from "../../services/noticias";
import { coverageText, cuando } from "../../services/resumen";

type Props = {
  tema: string;
  historias: Story[];
  inicio: number;
  siguiente: { texto: string; ir: () => void } | null;
  onVista: (s: Story) => void;
  onTerminar: () => void;
  onCerrar: () => void;
};

const NOTA =
  "inline-flex min-h-[48px] items-center rounded-xl border border-emerald-400 px-4 text-base font-semibold text-emerald-400 hover:bg-emerald-400/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400";

const Historia: React.FC<{ story: Story }> = ({ story }) => {
  const [elegir, setElegir] = useState(false);
  const { items } = story;
  const hora = cuando(story.lastAt);
  // El resumen del titular que se muestra; si ese medio no manda, el de otro que la cubra.
  const conResumen =
    items.find((h) => h.resumen && h.title === story.title) ?? items.find((h) => h.resumen);
  return (
    <>
      <p className="text-sm text-gray-300">
        {coverageText(story)}
        {hora && <> · {hora}</>}
      </p>
      <h2 className="mt-3 break-words text-pretty text-2xl font-bold leading-snug">{story.title}</h2>
      {conResumen && (
        <>
          <p className="mt-4 break-words text-lg leading-relaxed text-gray-200">{conResumen.resumen}</p>
          {items.length > 1 && (
            <p className="mt-2 text-sm text-gray-400">Resumen de {conResumen.source}</p>
          )}
        </>
      )}
      <div className="mt-6 flex flex-wrap gap-2">
        {items.length > 1 && !elegir ? (
          <button type="button" onClick={() => setElegir(true)} className={NOTA}>
            Leer la nota completa
          </button>
        ) : (
          items.map((h) => (
            <a key={h.url} href={h.url} target="_blank" rel="noopener noreferrer" className={NOTA}>
              {items.length > 1 ? h.source : "Leer la nota completa"}
              <span className="sr-only"> (abre {h.source} en otra pestaña)</span>
            </a>
          ))
        )}
      </div>
    </>
  );
};

export const Historias: React.FC<Props> = ({
  tema,
  historias,
  inicio,
  siguiente,
  onVista,
  onTerminar,
  onCerrar,
}) => {
  // La lista se congela al abrir: si llegan noticias nuevas, aparecen la próxima vez.
  const [lista] = useState(historias);
  const [desde] = useState(inicio);
  const [i, setI] = useState(inicio);
  const total = lista.length;
  const fin = i >= total;

  const avanzar = () => setI((n) => Math.min(total, n + 1));
  const volver = () => setI((n) => Math.max(0, n - 1));

  const avisos = useRef({ onVista, onTerminar });
  useEffect(() => {
    avisos.current = { onVista, onTerminar };
  });
  useEffect(() => {
    if (i < total) avisos.current.onVista(lista[i]);
    else avisos.current.onTerminar();
  }, [i, total, lista]);

  const recorridas = total - desde;

  return (
    <Pantallas
      etiqueta={`Historias de ${tema}`}
      titulo={fin ? tema : `${tema} · ${i + 1} de ${total}`}
      progreso={Math.min(i + 1, total) / total}
      clave={i}
      onAvanzar={avanzar}
      onVolver={volver}
      onCerrar={onCerrar}
      pie={
        fin ? (
          <div className="flex flex-col gap-3">
            {siguiente && (
              <button type="button" onClick={siguiente.ir} className={PRIMARIO}>
                {siguiente.texto}
              </button>
            )}
            <button type="button" onClick={onCerrar} className={siguiente ? SECUNDARIO : PRIMARIO}>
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
              {i === total - 1 ? "Terminar" : "Siguiente"}
            </button>
          </div>
        )
      }
    >
      {fin ? (
        <div className="text-center">
          <h2 className="text-2xl font-bold">Ya está al día</h2>
          <p className="mt-3 text-base text-gray-300">
            {recorridas === 1
              ? `Recorrió la última historia de ${tema}.`
              : `Recorrió ${recorridas} historias de ${tema}.`}
          </p>
        </div>
      ) : (
        <Historia story={lista[i]} />
      )}
    </Pantallas>
  );
};
