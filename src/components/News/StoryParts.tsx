// src/components/News/StoryParts.tsx
// Piezas chicas que comparten la vista rápida y el modo resumen.
import React from "react";
import type { Headline, Story } from "../../services/noticias";
import type { StoryStatus } from "../../hooks/useVisitas";
import { cuando } from "../../services/resumen";

export const StatusBadge: React.FC<{ status: StoryStatus; show: boolean }> = ({ status, show }) => {
  if (!show) return null;
  if (status === "nueva")
    return (
      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">Nueva</span>
    );
  if (status === "actualizada")
    return (
      <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-300">Actualizada</span>
    );
  return <span className="rounded-full bg-gray-700/60 px-2 py-0.5 text-[11px] font-medium text-gray-400">Vista</span>;
};

/**
 * "Cómo lo cuenta cada medio": un titular debajo del otro, todos con la misma
 * jerarquía visual. Sin colores ni etiquetas por medio. Cada uno lleva al original.
 */
export const ComoLoCuenta: React.FC<{
  story: Story;
  onOpen?: (h: Headline) => void;
}> = ({ story, onOpen }) => {
  const title = story.items.length > 1 ? "Cómo lo cuenta cada medio" : "Leela en el medio";
  return (
    <div>
      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">{title}</h4>
      <ul className="divide-y divide-gray-700/50 rounded-lg border border-gray-700/50">
        {story.items.map((h) => (
          <li key={h.url}>
            <a
              href={h.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onOpen?.(h)}
              className="flex items-start gap-3 px-3 py-3 hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-gray-400">
                  {h.source}
                  {cuando(h.publishedAt) && <span className="opacity-70"> · {cuando(h.publishedAt)}</span>}
                </span>
                <span className="mt-0.5 block text-[15px] leading-snug text-gray-100 break-words">{h.title}</span>
              </span>
              <span aria-hidden className="mt-4 shrink-0 text-gray-500">
                ↗
              </span>
              <span className="sr-only">(abre {h.source} en otra pestaña)</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};
