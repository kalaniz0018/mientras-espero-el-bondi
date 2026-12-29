import React from "react";

type CardProps = {
  title: string;
  icon?: React.ReactNode;
  accion?: React.ReactNode;
  children: React.ReactNode;
};

export const Card: React.FC<CardProps> = ({
  title,
  icon,
  accion,
  children,
}) => {
  const titulo = (
    <h2 className="text-lg font-bold mb-1 flex items-center gap-2">
      {icon && <span className="text-xl">{icon}</span>}
      {title}
    </h2>
  );
  return (
    <div
      className="bg-gray-800 text-tinta claro:ring-1 claro:ring-gray-700 
                    p-4 rounded-xl shadow h-full min-h-[100px] 
                    transition hover:shadow-lg hover:-translate-y-0.5"
    >
      {accion ? (
        <div className="mb-1 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 [&>h2]:mb-0">
          {titulo}
          {accion}
        </div>
      ) : (
        titulo
      )}
      {children}
    </div>
  );
};
