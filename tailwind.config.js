import plugin from "tailwindcss/plugin";

// Los colores salen de variables (ver src/index.css) para cambiar entre tema oscuro y claro.
const v = (nombre) => `rgb(var(--c-${nombre}) / <alpha-value>)`;

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      // Letra chica un poco más grande, para que se lea bien.
      fontSize: { xs: ["0.875rem", { lineHeight: "1.25rem" }] },
      colors: {
        tinta: v("tinta"),
        gray: { 50: "#f9fafb", 100: v("gray-100"), 200: v("gray-200"), 300: v("gray-300"), 400: v("gray-400"), 500: v("gray-500"), 600: v("gray-600"), 700: v("gray-700"), 800: v("gray-800"), 900: v("gray-900"), 950: v("gray-950") },
        emerald: { 50: "#ecfdf5", 100: v("emerald-100"), 200: v("emerald-200"), 300: v("emerald-300"), 400: v("emerald-400"), 500: v("emerald-500"), 600: v("emerald-600"), 700: v("emerald-700"), 800: v("emerald-800"), 900: v("emerald-900"), 950: "#022c22" },
        red: { 50: "#fef2f2", 100: "#fee2e2", 200: v("red-200"), 300: v("red-300"), 400: v("red-400"), 500: "#ef4444", 600: "#dc2626", 700: "#b91c1c", 800: "#991b1b", 900: "#7f1d1d", 950: "#450a0a" },
        amber: { 50: "#fffbeb", 100: "#fef3c7", 200: v("amber-200"), 300: v("amber-300"), 400: v("amber-400"), 500: "#f59e0b", 600: "#d97706", 700: "#b45309", 800: "#92400e", 900: "#78350f", 950: "#451a03" },
        sky: { 50: "#f0f9ff", 100: "#e0f2fe", 200: "#bae6fd", 300: v("sky-300"), 400: v("sky-400"), 500: "#0ea5e9", 600: "#0284c7", 700: "#0369a1", 800: "#075985", 900: "#0c4a6e", 950: "#082f49" },
        blue: { 50: "#eff6ff", 100: "#dbeafe", 200: "#bfdbfe", 300: "#93c5fd", 400: v("blue-400"), 500: "#3b82f6", 600: "#2563eb", 700: "#1d4ed8", 800: "#1e40af", 900: "#1e3a8a", 950: "#172554" },
        green: { 50: "#f0fdf4", 100: "#dcfce7", 200: "#bbf7d0", 300: "#86efac", 400: v("green-400"), 500: "#22c55e", 600: "#16a34a", 700: "#15803d", 800: "#166534", 900: "#14532d", 950: "#052e16" },
        slate: { 50: "#f8fafc", 100: "#f1f5f9", 200: "#e2e8f0", 300: v("slate-300"), 400: "#94a3b8", 500: "#64748b", 600: "#475569", 700: "#334155", 800: "#1e293b", 900: "#0f172a", 950: "#020617" },
      },
    },
  },
  plugins: [plugin(({ addVariant }) => addVariant("claro", ':root[data-tema="claro"] &'))],
};
