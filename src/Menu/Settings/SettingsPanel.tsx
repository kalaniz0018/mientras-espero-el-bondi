// src/Menu/Settings/SettingsPanel.tsx
import React, { useEffect, useMemo, useState } from "react";
import { WIDGETS, type WidgetId } from "../../widgets/registry";
import { FuentesPanel } from "./FuentesPanel";
import { TemasPanel } from "./TemasPanel";
import { OrderButtons } from "./OrderButtons";
import { LetraPanel } from "./LetraPanel";
import { AparienciaPanel } from "./AparienciaPanel";
import { LigasPanel } from "./LigasPanel";
import { DeportesPanel } from "./DeportesPanel";
import { AvisoGuardado } from "./AvisoGuardado";
import { BotonRestaurar } from "./BotonRestaurar";
import { avisarGuardado } from "./guardado";
import { InstallButton } from "../../components/Instalar/Instalar";

type Props = {
  visibleById: Record<WidgetId, boolean>;
  toggle: (id: WidgetId) => void;
  reset: () => void; // no lo usamos directo (el reset es sobre el borrador)
  order: WidgetId[];
  move: (id: WidgetId, dir: -1 | 1) => void;
};

// Defaults calculados desde el registro
function computeDefaults(): Record<WidgetId, boolean> {
  const entries = WIDGETS.map(
    (w) => [w.id, w.defaults?.visible ?? true] as const,
  );
  return Object.fromEntries(entries) as Record<WidgetId, boolean>;
}

export const SettingsPanel: React.FC<Props> = ({
  visibleById,
  toggle,
  order,
  move,
}) => {
  // Borrador local (no afecta el tablero hasta “Guardar cambios”)
  const [draft, setDraft] = useState<Record<WidgetId, boolean>>(visibleById);

  // Cuando cambie el estado real (p.ej. desde otro lado), reseteamos el borrador
  useEffect(() => {
    setDraft(visibleById);
  }, [visibleById]);

  // Cantidad seleccionada en el borrador
  const selectedCount = useMemo(
    () => Object.values(draft).filter(Boolean).length,
    [draft],
  );

  // Cambiar un checkbox en el borrador
  const toggleDraft = (id: WidgetId) => {
    setDraft((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Restaurar por defecto (en el borrador)
  const restoreDefaultsInDraft = () => {
    setDraft(computeDefaults());
  };

  // Aviso "Guardado ✓" que se muestra un ratito después de guardar
  const [guardado, setGuardado] = useState(false);

  // Guardar: diffs entre borrador y estado real → aplicar con toggle()
  const saveChanges = () => {
    (Object.keys(draft) as WidgetId[]).forEach((id) => {
      if (draft[id] !== visibleById[id]) {
        toggle(id);
      }
    });
    setGuardado(true);
    setTimeout(() => setGuardado(false), 2000);
  };

  return (
    <div className="p-4 text-gray-100">
      <p className="mb-4 text-xs text-gray-400">Tus preferencias quedan guardadas en este dispositivo.</p>
      <InstallButton />
      <AparienciaPanel />
      <LetraPanel />
      <p className="text-gray-400 mb-3 text-base sm:text-sm">
        Elegí qué widgets mostrar. Con las flechas cambiás el orden.
      </p>

      <div className="space-y-2">
        {order
          .map((id) => WIDGETS.find((w) => w.id === id))
          .filter((w): w is (typeof WIDGETS)[number] => !!w)
          .map((w, i, list) => (
            <div
              key={w.id}
              className="flex items-center gap-2 rounded-md bg-gray-700/30 hover:bg-gray-700/50 transition pl-3 pr-1 py-0.5"
            >
              <label className="flex flex-1 min-w-0 min-h-[44px] cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={draft[w.id]}
                  onChange={() => toggleDraft(w.id)}
                  className="accent-emerald-500 cursor-pointer h-5 w-5 sm:h-4 sm:w-4 shrink-0"
                />
                <span className="text-sm leading-tight">{w.label}</span>
              </label>
              <OrderButtons
                onUp={i > 0 ? () => {
                  move(w.id, -1);
                  avisarGuardado();
                } : undefined}
                onDown={i < list.length - 1 ? () => {
                  move(w.id, 1);
                  avisarGuardado();
                } : undefined}
                name={w.label}
              />
            </div>
          ))}
      </div>

      {/* Mensaje de validación */}
      {selectedCount === 0 && (
        <p className="mt-3 text-xs text-red-400">
          Debe haber al menos un widget seleccionado.
        </p>
      )}

      <div className="mt-4 grid grid-cols-1 gap-2">
        <button
          onClick={saveChanges}
          disabled={selectedCount === 0}
          className={`w-full font-medium rounded-md py-3 sm:py-2 text-base sm:text-sm
            ${
              selectedCount === 0
                ? "bg-gray-600 text-gray-300 cursor-not-allowed"
                : "bg-emerald-700 text-white hover:bg-emerald-800"
            }`}
        >
          {guardado ? "Guardado ✓" : "Guardar cambios"}
        </button>

        <BotonRestaurar
          texto="Restaurar por defecto (borrador)"
          restaurando="Restaurando widgets…"
          listo="Listo, tocá Guardar cambios"
          onRestaurar={restoreDefaultsInDraft}
        />
      </div>

      <TemasPanel />
      <FuentesPanel />
      <DeportesPanel />
      <LigasPanel />
      <AvisoGuardado />
    </div>
  );
};
