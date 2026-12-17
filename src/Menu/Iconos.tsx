import React from "react";

export type IconoProps = { className?: string };

const h = React.createElement;

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export const IconoConfig: React.FC<IconoProps> = ({ className = "h-5 w-5" }) =>
  h(
    "svg",
    { ...base, className },
    h("path", { d: "M21 4h-7" }),
    h("path", { d: "M10 4H3" }),
    h("path", { d: "M21 12h-9" }),
    h("path", { d: "M8 12H3" }),
    h("path", { d: "M21 20h-5" }),
    h("path", { d: "M12 20H3" }),
    h("path", { d: "M14 2v4" }),
    h("path", { d: "M8 10v4" }),
    h("path", { d: "M16 18v4" }),
  );

export const IconoAcerca: React.FC<IconoProps> = ({ className = "h-5 w-5" }) =>
  h(
    "svg",
    { ...base, className },
    h("circle", { cx: 12, cy: 12, r: 10 }),
    h("path", { d: "M12 16v-5" }),
    h("path", { d: "M12 8h.01" }),
  );

export const IconoContacto: React.FC<IconoProps> = ({
  className = "h-5 w-5",
}) =>
  h(
    "svg",
    { ...base, className },
    h("rect", { x: 2, y: 4, width: 20, height: 16, rx: 2 }),
    h("path", { d: "m22 6-10 7L2 6" }),
  );
