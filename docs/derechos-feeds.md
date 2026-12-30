# Uso de los feeds de los medios: qué revisamos

> **Esto no es asesoramiento legal.** Es una revisión hecha a mano (15/12/2026) de lo que cada
> medio publica en su `robots.txt` y, cuando lo encontramos, en sus términos de uso.
> Antes de monetizar conviene que lo mire un abogado.

## Qué hace la app con los feeds

- Lee el RSS público de cada medio **una vez cada ~15 minutos**, desde GitHub Actions.
- Se presenta con nombre propio (`mientras-espero-el-bondi/1.0 (lector RSS; …)`), no como un navegador.
- Muestra el nombre del medio, el titular tal cual y el enlace a la nota original.
- En el modo historias suma el **resumen corto que escribió el propio medio** (el `description` de su
  RSS, hasta 280 caracteres), con el nombre del medio y el enlace. Desde el 29/12/2026.
- **No** muestra resumen de **Perfil** (su licencia habla de títulos y enlaces) ni de **C5N** (pide
  autorización escrita): tienen `sinResumen` en `scripts/news-sources.mjs`. Para los demás medios
  no revisamos si sus términos permiten mostrarlo.
- **No** muestra fotos ni el texto de la nota. No usa IA.
- No pone etiquetas políticas ni puntajes a los medios.

## Medios con sitio propio

| Medio | Qué encontramos | Duda / riesgo |
|---|---|---|
| La Nación | `robots.txt` no bloquea el feed (`/arc/outboundfeeds/rss/`). | No revisamos los términos del sitio. |
| Infobae | `robots.txt` permite casi todo; el feed no está bloqueado. | No revisamos los términos del sitio. |
| Clarín | **No pudimos abrir el sitio** desde nuestro entorno. | Pendiente revisar a mano. |
| TN | **No pudimos abrir el sitio** desde nuestro entorno (mismo grupo que Clarín). | Pendiente revisar a mano. |
| Ámbito | `robots.txt` solo bloquea `/preview/`. | No revisamos los términos del sitio. |
| El Cronista | `robots.txt` permite `/`; el feed no está bloqueado. | No revisamos los términos del sitio. |
| Página/12 | `robots.txt` permite todo. | No revisamos los términos del sitio. |
| El Destape | `robots.txt` permite `/`, pide `Crawl-delay: 10`. | Cumplimos (1 pedido cada 15 min). |
| C5N | `robots.txt` no bloquea `/rss/`. Sus términos dicen que no se pueden poner enlaces hacia el sitio ni usar sus contenidos en otros sitios **sin autorización escrita**. | **Duda fuerte**: cláusula muy amplia (es común en medios argentinos). Consultar antes de monetizar o pedir permiso. |
| Chequeado | `robots.txt` bloquea `/feed/` para robots en general, pero lo **permite** a lectores de RSS (`UniversalFeedParser`, con `Crawl-delay: 15`). | Duda: somos un lector de RSS, pero no con ese nombre. Opción: pedirles permiso. |
| Noticias Argentinas | `robots.txt` bloquea a bots de IA y a un "Node.js scraper"; para el resto permite el sitio (bloquea `/api`). | Duda leve: nuestro lector está hecho en Node.js, aunque no usa ese nombre ni scrapea páginas. |
| Perfil | Tiene **términos específicos para su RSS**: licencia gratuita y revocable para mostrar títulos y enlaces en un sitio propio, sin alterarlos. Pide no hacer acciones comerciales que mencionen a Perfil sin autorización. | Uso actual parece dentro de la licencia. Revisar antes de monetizar. |
| La Izquierda Diario | Su `robots.txt` trae un aviso: **prohíbe juntar contenido de forma automática**, salvo para buscadores o con permiso escrito. | **Lo pusimos en pausa** en `scripts/news-sources.mjs`. Para volver a sumarlo: pedirles permiso por escrito. |

## Streaming (canales de YouTube)

Neura, Gelatina, Olga, Luzu TV, Blender, Vorterix, Carajo, AZZ, Bondi y Urbana Play se leen
con el feed público de videos que YouTube ofrece para cada canal.

- Duda: los términos de YouTube limitan el acceso automatizado. El feed por canal es público
  y solo mostramos título + enlace al video (sin incrustar ni miniaturas), pero no lo revisamos a fondo.
- El buscador de canal por `@usuario` (que lee la página de YouTube) es solo un plan B;
  todos los canales ya tienen su `channelId` fijo.

## Próximos pasos sugeridos

1. Revisar a mano Clarín y TN.
2. Antes de monetizar: consulta legal, y pedir permiso escrito a C5N, Chequeado y La Izquierda Diario.
3. Si un medio pide que lo saquemos, se borra su línea en `scripts/news-sources.mjs` y listo.
