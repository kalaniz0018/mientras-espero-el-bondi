import React, { useEffect, useSyncExternalStore } from "react";
import { Panel } from "../UI/Panel";

interface EventoInstalacion extends Event {
  prompt: () => Promise<void>;
}

type Estado = {
  instalador: EventoInstalacion | null;
  instalada: boolean;
  visto: boolean;
  abierto: boolean;
};

const CLAVE_VISTO = "meeb:instalar-visto";

const agente = navigator.userAgent;
const esAndroid = /android/i.test(agente);
const esSafariIphone =
  /iphone|ipad|ipod/i.test(agente) && /safari/i.test(agente) && !/crios|fxios|edgios|opios/i.test(agente);

const leerVisto = () => {
  try {
    return localStorage.getItem(CLAVE_VISTO) === "1";
  } catch {
    return false;
  }
};

let estado: Estado = {
  instalador: null,
  instalada:
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true,
  visto: leerVisto(),
  abierto: false,
};

const suscriptores = new Set<() => void>();

const actualizar = (cambios: Partial<Estado>) => {
  estado = { ...estado, ...cambios };
  suscriptores.forEach((avisar) => avisar());
};

window.addEventListener("beforeinstallprompt", (evento) => {
  evento.preventDefault();
  actualizar({ instalador: evento as EventoInstalacion });
});

window.addEventListener("appinstalled", () => actualizar({ instalada: true, abierto: false }));

const suscribir = (avisar: () => void) => {
  suscriptores.add(avisar);
  return () => {
    suscriptores.delete(avisar);
  };
};

const useInstalacion = () => useSyncExternalStore(suscribir, () => estado);

const puedeOfrecer = ({ instalador, instalada }: Estado) =>
  !instalada && (esSafariIphone || (esAndroid && instalador !== null));

const cerrar = () => {
  try {
    localStorage.setItem(CLAVE_VISTO, "1");
  } catch {
    estado = { ...estado, visto: true };
  }
  actualizar({ visto: true, abierto: false });
};

const instalar = async () => {
  const { instalador } = estado;
  if (!instalador) return;
  cerrar();
  await instalador.prompt();
  actualizar({ instalador: null });
};

const PRIMARIO = "h-12 flex-1 rounded-xl bg-emerald-400 text-base font-bold text-gray-900 hover:bg-emerald-300";

export const InstallPrompt: React.FC = () => {
  const actual = useInstalacion();
  const visible = puedeOfrecer(actual) && (actual.abierto || !actual.visto);

  useEffect(() => {
    if (actual.instalada) cerrar();
  }, [actual.instalada]);

  if (!visible) return null;

  return (
    <Panel titulo="Instalar aplicación" onCerrar={cerrar}>
      <div className="px-1 pt-2">
        {esSafariIphone ? (
          <>
            <p className="text-base text-gray-200">Para instalar la aplicación en su teléfono, desde Safari:</p>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-base text-gray-100">
              <li>
                Toque <strong>Compartir</strong> (a veces está dentro del menú, al lado de la dirección).
              </li>
              <li>
                Deslice hacia abajo y toque <strong>Agregar a inicio</strong>.
              </li>
              <li>
                Toque <strong>Agregar</strong>.
              </li>
            </ol>
            <div className="mt-4 flex">
              <button type="button" onClick={cerrar} className={PRIMARIO}>
                Entendido
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-base text-gray-200">
              Puede instalar Mientras espero el bondi en su teléfono para acceder de forma rápida y sencilla.
            </p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={cerrar}
                className="h-12 flex-1 rounded-xl border border-gray-600 text-base font-semibold"
              >
                Ahora no
              </button>
              <button type="button" onClick={instalar} className={PRIMARIO}>
                Instalar
              </button>
            </div>
          </>
        )}
      </div>
    </Panel>
  );
};

export const InstallButton: React.FC = () => {
  const actual = useInstalacion();

  if (!puedeOfrecer(actual) || !actual.visto) return null;

  return (
    <div className="mb-4">
      <button
        type="button"
        onClick={esSafariIphone ? () => actualizar({ abierto: true }) : instalar}
        className={`w-full ${PRIMARIO}`}
      >
        {esSafariIphone ? "Ver pasos para instalar" : "Instalar aplicación"}
      </button>
    </div>
  );
};
