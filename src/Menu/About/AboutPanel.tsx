import React from "react";

const HISTORIA = [
  "Quien viaja en transporte público sabe cuánto tiempo se va esperando. Lo usé toda mi vida y siempre busqué aprovechar esos minutos sin terminar perdida en las redes sociales: leer algo interesante, aprender algo nuevo o ejercitar un poco la cabeza.",
  "La idea surgió de una charla con mi pareja, que me propuso crear un espacio con un poco de todo, para leer en dos o tres minutos lo que a cada uno le interesa mientras espera. Me quedó dando vueltas y empecé a construirlo, probando, corrigiendo y escuchando a amigos y familiares.",
  "Mientras espero el bondi reúne en un mismo lugar información de nuestra vida cotidiana, para estar al tanto sin tener que recorrer distintos sitios ni saber dónde buscar. También quiere ser una forma entretenida de aprender, porque el saber no está solo en los espacios formales.",
  "Soy desarrolladora, formada en gran parte de manera autodidacta, y este proyecto nace de la pasión por programar y diseñar. Ojalá te acompañe, la sientas un poco tuya y te deje algo en cada espera.",
];

const FUENTES: { dato: string; fuente: string; url?: string }[] = [
  { dato: "Dólar", fuente: "DolarAPI" },
  { dato: "Historial del dólar", fuente: "ArgentinaDatos" },
  { dato: "Feriados", fuente: "ArgentinaDatos" },
  { dato: "Precios, sueldos, canasta, trabajo, pobreza y economía", fuente: "INDEC" },
  { dato: "Clase media y clase alta", fuente: "IDECBA, Ciudad de Buenos Aires" },
  { dato: "Pobreza e indigencia", fuente: "UCA, Observatorio de la Deuda Social Argentina" },
  { dato: "Clima", fuente: "Open-Meteo.com", url: "https://open-meteo.com/" },
  { dato: "Efemérides", fuente: "Wikipedia", url: "https://es.wikipedia.org/" },
  {
    dato: "Noticias",
    fuente:
      "La Nación, Infobae, Clarín, TN, Ámbito, El Cronista, Página/12, El Destape, C5N, Chequeado, Noticias Argentinas y Perfil",
  },
  {
    dato: "Streaming y radio, desde sus canales de YouTube",
    fuente:
      "C5N, Neura, Gelatina, Olga, Luzu TV, Blender, Vorterix, Carajo, AZZ, Bondi, Urbana Play, Radio con Vos, Un Poco de Ruido y La Juntada de los Artistas",
  },
  { dato: "Fútbol", fuente: "ESPN" },
  { dato: "Básquet", fuente: "ESPN y Liga Nacional" },
  { dato: "Tenis", fuente: "ESPN" },
  { dato: "Fórmula 1", fuente: "Jolpica F1 y ESPN" },
  { dato: "Ajedrez", fuente: "Lichess" },
  {
    dato: "Descuentos",
    fuente: "MODO, Carrefour, Farmacity, Supermercados Día, Lucciano's y Café Martínez",
  },
];

export const AboutPanel: React.FC = () => (
  <div className="space-y-6 p-4 text-sm text-gray-100">
    <section className="space-y-3">
      <p className="text-base font-semibold">
        Todo lo que te importa. En lo que tarda en llegar el bondi.
      </p>
      {HISTORIA.map((parrafo) => (
        <p key={parrafo} className="leading-relaxed text-gray-300">
          {parrafo}
        </p>
      ))}
    </section>

    <section className="space-y-2">
      <h3 className="font-semibold">De dónde salen los datos</h3>
      <ul className="space-y-1 text-gray-300">
        {FUENTES.map((f) => (
          <li key={f.dato}>
            <span className="text-gray-100">{f.dato}:</span>{" "}
            {f.url ? (
              <a href={f.url} target="_blank" rel="noopener noreferrer" className="underline">
                {f.fuente}
              </a>
            ) : (
              f.fuente
            )}
          </li>
        ))}
      </ul>
    </section>
  </div>
);
