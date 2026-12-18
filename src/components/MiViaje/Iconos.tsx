import React from "react";

type P = { className?: string };

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

export const IconoRuta: React.FC<P> = ({ className }) => (
  <svg {...base} className={className}>
    <circle cx="6" cy="18" r="2.5" />
    <path d="M18 10.5c-2-2.2-3-3.7-3-5a3 3 0 0 1 6 0c0 1.3-1 2.8-3 5Z" />
    <circle cx="18" cy="5.5" r="0.8" />
    <path d="M8.5 18H14a3 3 0 0 0 0-6h-3a2.5 2.5 0 0 1 0-5h1" />
  </svg>
);

export const IconoSubte: React.FC<P> = ({ className }) => (
  <svg {...base} className={className}>
    <rect x="5" y="3" width="14" height="14" rx="3" />
    <path d="M5 11h14" />
    <circle cx="9" cy="14" r="0.6" />
    <circle cx="15" cy="14" r="0.6" />
    <path d="M8 21l2-4M16 21l-2-4" />
  </svg>
);

export const IconoColectivo: React.FC<P> = ({ className }) => (
  <svg {...base} className={className}>
    <rect x="4" y="3" width="16" height="15" rx="2.5" />
    <path d="M4 11h16M4 7h16" />
    <circle cx="8" cy="14.5" r="0.6" />
    <circle cx="16" cy="14.5" r="0.6" />
    <path d="M7 18v2.5M17 18v2.5" />
  </svg>
);

export const IconoTren: React.FC<P> = ({ className }) => (
  <svg {...base} className={className}>
    <rect x="6" y="3" width="12" height="13" rx="2" />
    <path d="M6 9h12M10 6h4" />
    <circle cx="9.5" cy="12.5" r="0.6" />
    <circle cx="14.5" cy="12.5" r="0.6" />
    <path d="M8 21l2-5M16 21l-2-5M9 19h6" />
  </svg>
);

export const IconoLapiz: React.FC<P> = ({ className }) => (
  <svg {...base} className={className}>
    <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Z" />
    <path d="M13.5 6.5l4 4" />
  </svg>
);

export const IconoAviso: React.FC<P> = ({ className }) => (
  <svg {...base} className={className}>
    <path d="M12 4 2.5 20h19L12 4Z" />
    <path d="M12 10v4.5" />
    <circle cx="12" cy="17.2" r="0.5" />
  </svg>
);

export const IconoCheck: React.FC<P> = ({ className }) => (
  <svg {...base} strokeWidth={2.4} className={className}>
    <path d="M5 12.5 10 17.5 19 7" />
  </svg>
);

export const IconoCruz: React.FC<P> = ({ className }) => (
  <svg {...base} strokeWidth={2.2} className={className}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);

export const IconoVolver: React.FC<P> = ({ className }) => (
  <svg {...base} strokeWidth={2} className={className}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </svg>
);

export const IconoTipo: React.FC<{
  tipo: "subte" | "colectivo" | "tren";
  className?: string;
}> = ({ tipo, className }) =>
  tipo === "subte" ? (
    <IconoSubte className={className} />
  ) : tipo === "colectivo" ? (
    <IconoColectivo className={className} />
  ) : (
    <IconoTren className={className} />
  );
