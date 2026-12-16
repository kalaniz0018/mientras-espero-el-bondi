import { useEffect, useState } from "react";

const calcularColumnas = () => {
  if (window.matchMedia("(min-width: 1024px)").matches) return 3;
  if (window.matchMedia("(min-width: 640px)").matches) return 2;
  return 1;
};

export const useColumnas = () => {
  const [columnas, setColumnas] = useState(calcularColumnas);

  useEffect(() => {
    const actualizar = () => setColumnas(calcularColumnas());
    window.addEventListener("resize", actualizar);
    return () => window.removeEventListener("resize", actualizar);
  }, []);

  return columnas;
};
