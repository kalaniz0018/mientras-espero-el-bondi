import React, { useState, useEffect } from "react";
import { SettingsPanel } from "./Settings/SettingsPanel";
import { AboutPanel } from "./About/AboutPanel";
import { ContactoPanel } from "./Contacto/ContactoPanel";
import { SECCIONES, type Panel } from "./secciones";
import { type WidgetId } from "../widgets/registry";
import { useAtras } from "../hooks/useAtras";

type Props = {
  visibleById: Record<WidgetId, boolean>;
  toggle: (id: WidgetId) => void;
  reset: () => void;
  order: WidgetId[];
  move: (id: WidgetId, dir: -1 | 1) => void;
};

declare global {
  interface Window {
    openSettings?: (panel: Panel) => void;
  }
}

export const Launcher: React.FC<Props> = ({
  visibleById,
  toggle,
  reset,
  order,
  move,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<Panel>("config");
  const [isMobile, setIsMobile] = useState(false);
  useAtras(() => setIsOpen(false), isOpen);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) =>
      e.key === "Escape" && setIsOpen(false);
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  useEffect(() => {
    window.openSettings = (panel: Panel) => {
      setActivePanel(panel);
      setIsOpen(true);
    };
    return () => {
      delete window.openSettings;
    };
  }, []);

  if (!isOpen) return null;

  const titulo = SECCIONES.find((s) => s.id === activePanel)?.titulo ?? "Menú";

  return (
    <>
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
        onClick={() => setIsOpen(false)}
      />

      {/* Desktop: panel individual */}
      {!isMobile && (
        <div className="fixed top-0 right-0 h-full w-80 bg-gray-800 text-gray-100 z-50 shadow-lg flex flex-col">
          <div className="flex items-center justify-between px-4 py-4 border-b border-gray-700">
            <h2 className="font-semibold text-lg capitalize">{titulo}</h2>
            <button
              onClick={() => setIsOpen(false)}
              aria-label="Cerrar menú"
              className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-xl text-gray-300 hover:bg-tinta/10 hover:text-tinta"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            {activePanel === "config" && (
              <SettingsPanel
                visibleById={visibleById}
                toggle={toggle}
                reset={reset}
                order={order}
                move={move}
              />
            )}
            {activePanel === "about" && <AboutPanel />}
            {activePanel === "contacto" && <ContactoPanel />}
          </div>
        </div>
      )}

      {isMobile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menú"
          className="fixed inset-0 bg-gray-800 text-gray-100 z-50 flex flex-col"
        >
          <div className="flex items-center justify-between pl-4 pr-2 py-2 border-b border-gray-700">
            <h2 className="font-semibold text-lg">{titulo}</h2>
            <button
              onClick={() => setIsOpen(false)}
              aria-label="Cerrar menú"
              className="flex h-11 w-11 items-center justify-center rounded-full text-xl text-gray-300 hover:bg-tinta/10 hover:text-tinta"
            >
              ✕
            </button>
          </div>

          <nav
            className="grid grid-cols-3 gap-1 border-b border-gray-700 px-2 py-2"
            aria-label="Secciones del menú"
          >
            {SECCIONES.map(({ id, corto, Icono }) => (
              <button
                key={id}
                onClick={() => setActivePanel(id)}
                aria-current={activePanel === id ? "page" : undefined}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-1 text-sm font-medium transition ${
                  activePanel === id
                    ? "bg-emerald-700 text-white"
                    : "text-gray-300 hover:bg-gray-700"
                }`}
              >
                <Icono className="h-4 w-4 shrink-0" />
                {corto}
              </button>
            ))}
          </nav>

          <main className="flex-1 min-h-0 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
            {activePanel === "config" && (
              <SettingsPanel
                visibleById={visibleById}
                toggle={toggle}
                reset={reset}
                order={order}
                move={move}
              />
            )}
            {activePanel === "about" && <AboutPanel />}
            {activePanel === "contacto" && <ContactoPanel />}
          </main>
        </div>
      )}
    </>
  );
};
