// src/components/UI/MoreButton.tsx
import React from "react";

/** "Ver más" de a poco, y "Ver menos" cuando ya está todo */
export const MoreButton: React.FC<{ shown: number; total: number; first: number; onChange: (n: number) => void; step: number }> = ({
  shown,
  total,
  first,
  onChange,
  step,
}) => {
  if (total <= first) return null;
  const quedan = total - shown;
  return (
    <button
      type="button"
      onClick={() => onChange(quedan > 0 ? Math.min(total, shown + step) : first)}
      className="mt-2 min-h-[44px] w-full rounded-lg py-2.5 text-sm font-semibold text-emerald-400 hover:bg-white/5"
    >
      {quedan > 0 ? `Ver ${Math.min(step, quedan)} más` : "Ver menos"}
    </button>
  );
};
