// src/Menu/Settings/OrderButtons.tsx
// Flechitas para subir y bajar algo en una lista.
import React from "react";

const cls =
  "flex h-11 w-11 items-center text-lg justify-center rounded-md text-gray-300 hover:bg-gray-600 disabled:opacity-25 disabled:hover:bg-transparent";

export const OrderButtons: React.FC<{ onUp?: () => void; onDown?: () => void; name: string }> = ({ onUp, onDown, name }) => (
  <span className="flex shrink-0">
    <button type="button" className={cls} onClick={onUp} disabled={!onUp} aria-label={`Subir ${name}`}>
      ↑
    </button>
    <button type="button" className={cls} onClick={onDown} disabled={!onDown} aria-label={`Bajar ${name}`}>
      ↓
    </button>
  </span>
);
