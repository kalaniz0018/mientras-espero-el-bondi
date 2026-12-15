// src/hooks/useDashboardPrefs.ts
import { useEffect, useState } from "react";
import { WIDGETS, type WidgetId } from "../widgets/registry";

/** Clave de localStorage (versionable para futuras migraciones) */
const STORAGE_KEY = "dashboardPrefs@v1";

type PrefsState = {
  visibleById: Record<WidgetId, boolean>;
  order: WidgetId[];
};

export function useDashboardPrefs() {
  const buildDefaults = (): PrefsState => ({
    visibleById: Object.fromEntries(
      WIDGETS.map((w) => [w.id, w.defaults?.visible ?? true])
    ) as Record<WidgetId, boolean>,
    order: WIDGETS.map((w) => w.id),
  });

  const [prefs, setPrefs] = useState<PrefsState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Sincroniza ids por si hubo cambios en el registro
        const synced = buildDefaults();
        for (const id of Object.keys(synced.visibleById)) {
          if (id in parsed.visibleById)
            synced.visibleById[id as WidgetId] = parsed.visibleById[id];
        }
        // Orden guardado, sin ids viejos, y con los widgets nuevos al final
        if (Array.isArray(parsed.order)) {
          const known = parsed.order.filter((id: WidgetId) => id in synced.visibleById);
          synced.order = [...known, ...synced.order.filter((id) => !known.includes(id))];
        }
        return synced;
      }
    } catch {
      /* ignore */
    }
    return buildDefaults();
  });

  // Persistencia automática
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  // Métodos públicos
  const setVisible = (id: WidgetId, visible: boolean) =>
    setPrefs((p) => ({
      ...p,
      visibleById: { ...p.visibleById, [id]: visible },
    }));

  const toggle = (id: WidgetId) =>
    setPrefs((p) => ({
      ...p,
      visibleById: { ...p.visibleById, [id]: !p.visibleById[id] },
    }));

  const reset = () => setPrefs(buildDefaults());

  /** Sube (-1) o baja (+1) un widget en el tablero */
  const move = (id: WidgetId, dir: -1 | 1) =>
    setPrefs((p) => {
      const order = [...p.order];
      const i = order.indexOf(id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= order.length) return p;
      [order[i], order[j]] = [order[j], order[i]];
      return { ...p, order };
    });

  return { ...prefs, setVisible, toggle, reset, move };
}
