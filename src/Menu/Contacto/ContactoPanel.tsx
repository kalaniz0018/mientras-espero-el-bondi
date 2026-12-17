import React from "react";
import { IconoContacto } from "../Iconos";

const EMAIL_CONTACTO = "esperoelbondi@gmail.com";
const ASUNTO = "Sugerencia o problema - Mientras espero el bondi";
const CUERPO = "Motivo (problema / sugerencia / otro):\n\nMensaje:\n";

const enlace = `mailto:${EMAIL_CONTACTO}?subject=${encodeURIComponent(ASUNTO)}&body=${encodeURIComponent(CUERPO)}`;

export const ContactoPanel: React.FC = () => (
  <div className="space-y-4 p-4 text-sm text-gray-100">
    <p>¿Encontraste un problema o tenés una idea? Contanos.</p>
    <a
      href={enlace}
      className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 font-semibold text-white hover:bg-emerald-500"
    >
      <IconoContacto />
      Escribinos
    </a>
    <p className="text-xs text-gray-400">
      Se abre tu app de mail con el asunto ya armado. Si no se abre, escribinos
      a {EMAIL_CONTACTO}.
    </p>
  </div>
);
