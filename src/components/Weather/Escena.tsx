// Cielo ilustrado y animado, con dibujos propios (sin emojis ni imágenes externas).
import React from "react";
import "./Escena.css";
import type { Tipo } from "./fondoEscena";

const Nube: React.FC<{ x: number; y: number; color: string; escala?: number; lento?: boolean }> = ({
  x,
  y,
  color,
  escala = 1,
  lento,
}) => (
  <g transform={`translate(${x} ${y}) scale(${escala})`}>
    <g className="clima-nube" style={lento ? { animationDuration: "11s" } : undefined} fill={color}>
      <circle cx="28" cy="22" r="20" />
      <circle cx="58" cy="14" r="27" />
      <circle cx="90" cy="26" r="18" />
      <rect x="8" y="24" width="100" height="22" rx="11" />
    </g>
  </g>
);

const GOTAS = [
  [190, 62], [215, 78], [238, 66], [262, 84], [288, 70], [312, 88], [338, 72], [226, 108], [276, 112], [322, 116], [250, 130], [300, 134],
];

const Sol = () => (
  <g>
    <g className="clima-gira" stroke="#fcd34d" strokeWidth="5" strokeLinecap="round">
      <path d="M285 22v14M285 100v14M239 68h14M317 68h14M252 35l10 10M308 91l10 10M252 101l10-10M308 45l10-10" />
    </g>
    <circle cx="285" cy="68" r="24" fill="#fbbf24" />
  </g>
);

const Luna = () => (
  <g>
    <path d="M292 36a32 32 0 1 0 28 46 26 26 0 0 1-28-46z" fill="#fde68a" />
    {[[170, 30], [215, 62], [245, 24], [340, 34], [330, 110], [205, 112]].map(([x, y], i) => (
      <circle key={x} className="clima-brilla" style={{ animationDelay: `${i * 0.5}s` }} cx={x} cy={y} r="2" fill="#fff" />
    ))}
  </g>
);

export const Escena: React.FC<{ tipo: Tipo; isDay: boolean }> = ({ tipo, isDay }) => {
  const mojado = tipo === "lluvia" || tipo === "tormenta";
  return (
    <svg
      viewBox="0 0 360 160"
      preserveAspectRatio="xMaxYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      {(tipo === "despejado" || tipo === "parcial" || tipo === "frio") && (isDay ? <Sol /> : <Luna />)}

      {tipo === "despejado" && isDay && <Nube x={170} y={96} color="#dbeafe" escala={0.55} />}
      {tipo === "parcial" && <Nube x={220} y={72} color={isDay ? "#e0f2fe" : "#475581"} />}

      {tipo === "nublado" && (
        <>
          <Nube x={150} y={18} color={isDay ? "#b6c4d6" : "#2f3b66"} escala={0.8} lento />
          <Nube x={235} y={50} color={isDay ? "#dbe4ee" : "#475581"} />
          <Nube x={180} y={92} color={isDay ? "#c7d3e2" : "#38457a"} escala={0.7} />
        </>
      )}

      {mojado && (
        <>
          <Nube x={150} y={0} color="#2c3a5e" escala={1.1} lento />
          <Nube x={245} y={14} color="#3d4f7a" escala={1.1} />
          {tipo === "tormenta" && <path className="clima-rayo" d="M286 60l-18 34h13l-10 30 33-42h-15l12-22z" fill="#fcd34d" />}
          <g stroke="#7dd3fc" strokeWidth="2.5" strokeLinecap="round">
            {GOTAS.map(([x, y], i) => (
              <path key={x + y} className="clima-gota" style={{ animationDelay: `${(i % 5) * -0.18}s` }} d={`M${x} ${y}l-4 11`} />
            ))}
          </g>
        </>
      )}

      {tipo === "niebla" && (
        <g stroke="#e2e8f0" strokeWidth="9" strokeLinecap="round" opacity="0.7">
          {[40, 66, 92, 118].map((y, i) => (
            <path key={y} className="clima-nube" style={{ animationDuration: `${5 + i}s` }} d={`M${190 + i * 14} ${y}h130`} />
          ))}
        </g>
      )}

      {tipo === "viento" && (
        <>
          <Nube x={240} y={14} color={isDay ? "#dbeafe" : "#475581"} escala={0.8} />
          <g stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" fill="none">
            {["M200 70h90a12 12 0 1 0-12-12", "M180 96h130a12 12 0 1 1-12 12", "M220 122h80"].map((d, i) => (
              <path key={d} className="clima-sopla" style={{ animationDelay: `${i * -0.8}s` }} d={d} />
            ))}
          </g>
        </>
      )}

      {tipo === "frio" && (
        <g stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round">
          {[[200, 40], [235, 90], [320, 110], [180, 100], [340, 44], [262, 128]].map(([x, y], i) => (
            <path key={x} className="clima-flota" style={{ animationDelay: `${i * -0.8}s` }} d={`M${x - 5} ${y}h10M${x} ${y - 5}v10M${x - 4} ${y - 4}l8 8M${x - 4} ${y + 4}l8-8`} />
          ))}
        </g>
      )}
    </svg>
  );
};
