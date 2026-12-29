// Temporal: muestra las medidas en pantalla para encontrar qué ensancha la página.
const caja = document.createElement("pre");
caja.style.cssText =
  "position:fixed;left:8px;top:64px;width:300px;z-index:9999;margin:0;padding:8px;background:#000;color:#0f0;font-size:11px;line-height:1.4;white-space:pre-wrap;word-break:break-all;pointer-events:none";

const medir = () => {
  const raiz = document.documentElement;
  const ancho = raiz.clientWidth;
  const sobran = [...document.querySelectorAll("#root *")]
    .filter((e) => e.getBoundingClientRect().right > ancho + 1)
    .slice(0, 6)
    .map((e) => `${e.tagName} ${Math.round(e.getBoundingClientRect().width)} ${(e.getAttribute("class") ?? "").slice(0, 60)}`);
  caja.textContent = [
    `ventana ${window.innerWidth}`,
    `pagina ${ancho} / ${raiz.scrollWidth}`,
    `visible ${Math.round(window.visualViewport?.width ?? 0)} x${window.visualViewport?.scale ?? 1}`,
    `pantalla ${window.screen.width} dpr ${window.devicePixelRatio}`,
    `header ${document.querySelector("header")?.offsetWidth ?? 0}`,
    ...sobran,
  ].join("\n");
};

document.body.appendChild(caja);
setInterval(medir, 1000);
