import React from "react";

const POR_QUE_EXISTE = "Acá va por qué existe la app. Escribilo vos.";

const FUENTES = [
  { dato: "Dólar", fuente: "DolarAPI" },
  { dato: "Feriados", fuente: "ArgentinaDatos" },
  { dato: "Precios, sueldos, canasta, trabajo, pobreza y economía", fuente: "INDEC" },
  { dato: "Clase media y clase alta", fuente: "IDECBA, Ciudad de Buenos Aires" },
  { dato: "Pobreza y cómo vivimos", fuente: "UCA, Observatorio de la Deuda Social Argentina" },
  { dato: "Clima", fuente: "Open-Meteo" },
  { dato: "Efemérides", fuente: "Wikipedia" },
  { dato: "Noticias", fuente: "Los medios, desde sus feeds públicos" },
  { dato: "Streaming", fuente: "Los canales de YouTube de cada streaming" },
  { dato: "Descuentos", fuente: "MODO y las páginas públicas de cada comercio" },
];

export const AboutPanel: React.FC = () => (
  <div className="space-y-6 p-4 text-sm text-gray-100">
    <section className="space-y-2">
      <p className="text-base font-semibold">
        Todo lo que te importa. En lo que tarda en llegar el bondi.
      </p>
      <p className="text-gray-300">{POR_QUE_EXISTE}</p>
    </section>

    <section className="space-y-2">
      <h3 className="font-semibold">De dónde salen los datos</h3>
      <ul className="space-y-1 text-gray-300">
        {FUENTES.map((f) => (
          <li key={f.dato}>
            <span className="text-gray-100">{f.dato}:</span> {f.fuente}
          </li>
        ))}
      </ul>
    </section>

    <section className="space-y-2">
      <h3 className="font-semibold">Qué se guarda en tu celu</h3>
      <p className="text-gray-300">
        Tus preferencias, lo que anotás en "Recordatorios" y algunos datos para que
        la app cargue rápido. Todo queda en este navegador. No hay cuenta ni
        login, y no nos llega nada.
      </p>
    </section>
  </div>
);
