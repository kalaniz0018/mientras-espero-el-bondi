import { useEffect } from "react";
import { useDashboardPrefs } from "./hooks/useDashboardPrefs";
import { useColumnas } from "./hooks/useColumnas";
import { WIDGETS } from "./widgets/registry";
import { Launcher } from "./Menu/Launcher";
import { SECCIONES } from "./Menu/secciones";
import { InstallPrompt } from "./components/Instalar/Instalar";

function App() {
  useEffect(() => {
    document.documentElement.classList.add("dark");
  }, []);

  const { visibleById, order, toggle, reset, move } = useDashboardPrefs();
  const columnas = useColumnas();

  const visibles = order.filter(
    (id) => visibleById[id] && WIDGETS.some((w) => w.id === id),
  );
  const grupos = Array.from({ length: columnas }, (_, c) =>
    visibles.filter((_, i) => i % columnas === c),
  );

  const fullDate = new Date().toLocaleDateString("es-AR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <header className="sticky top-0 z-50 bg-gray-900/95 backdrop-blur border-b border-gray-800">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
          <div className="text-lg sm:text-xl font-extrabold tracking-tight">
            Mientras espero el 🚌
          </div>

          <nav className="hidden sm:flex items-center gap-6 text-sm">
            {SECCIONES.map(({ id, corto, Icono }) => (
              <button
                key={id}
                onClick={() => window.openSettings?.(id)}
                className="flex min-h-[44px] items-center gap-1.5 hover:text-emerald-400 transition"
              >
                <Icono className="h-4 w-4" />
                {corto}
              </button>
            ))}
          </nav>

          <button
            onClick={() => window.openSettings?.("config")}
            className="sm:hidden -mr-2 flex h-11 w-11 items-center justify-center text-2xl hover:text-white text-gray-300"
            aria-label="Abrir menú"
          >
            ☰
          </button>
        </div>
      </header>

      <main className="py-6 px-4 flex justify-center">
        <div className="w-full min-w-0 max-w-6xl">
          <p className="mb-4 text-xs sm:text-sm text-gray-300 text-center sm:text-right capitalize">
            {fullDate}
          </p>

          <div className="flex items-start gap-4">
            {grupos.map((ids, c) => (
              <div key={c} className="flex min-w-0 flex-1 flex-col gap-6">
                {ids.map((id) => {
                  const widget = WIDGETS.find((w) => w.id === id);
                  if (!widget) return null;
                  const Component = widget.component;
                  return <Component key={id} />;
                })}
              </div>
            ))}
          </div>
        </div>
      </main>

      <Launcher
        visibleById={visibleById}
        toggle={toggle}
        reset={reset}
        order={order}
        move={move}
      />

      <InstallPrompt />
    </div>
  );
}

export default App;
