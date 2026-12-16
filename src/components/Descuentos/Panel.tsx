import { useEffect, useId, useRef, type ReactNode } from "react";

type Props = { titulo: ReactNode; children: ReactNode; cerrar: () => void };

export function Panel({ titulo, children, cerrar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const inicio = useRef<number | null>(null);
  const id = useId();

  useEffect(() => {
    const panel = dialogo.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.showModal();
    return () => {
      panel.close();
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={id}
      className="descuentos-panel"
      onCancel={cerrar}
      onClick={e => { if (e.target === e.currentTarget) cerrar(); }}
    >
      <div className="px-5 pb-5">
        <div
          className="touch-none pt-3"
          onPointerDown={e => {
            if ((e.target as Element).closest("button")) return;
            inicio.current = e.clientY;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={e => {
            if (inicio.current === null) return;
            dialogo.current!.style.transform = 'translateY(' + Math.max(0, e.clientY - inicio.current) + 'px)';
          }}
          onPointerUp={e => {
            if (inicio.current !== null && e.clientY - inicio.current > 64) cerrar();
          }}
          onLostPointerCapture={() => {
            inicio.current = null;
            if (dialogo.current) dialogo.current.style.transform = "";
          }}
        >
          <div className="mx-auto mb-3 h-1 w-12 rounded bg-slate-400" />
          <div className="flex items-start justify-between gap-2">
            <h3 id={id} className="flex min-h-11 items-center gap-3 text-lg font-bold">{titulo}</h3>
            <button type="button" aria-label="Cerrar" className="-mr-2 h-11 w-11 shrink-0 text-2xl text-slate-300" onClick={cerrar}>✕</button>
          </div>
        </div>
        {children}
      </div>
    </dialog>
  );
}
