# Guía Práctica para Convertir SVG a PNG: Fondo Transparente y Escala Retina HD

Si todavía estás decidiendo qué formato usar en tu proyecto, consulta primero nuestra comparativa técnica en [SVG vs PNG: Comparativa Técnica y Casos de Uso](/resources/svg-vs-png). Esta guía se centra exclusivamente en el **flujo práctico** para convertir un SVG existente en un PNG nítido y listo para producción, sin bordes borrosos, recortes ni pérdida de transparencia.

![Flujo profesional para convertir SVG a PNG](/content/images/convert-svg-png-meme.jpg)
*Abandona las capturas de pantalla: la rasterización local en Canvas ofrece PNG exactos al píxel.*

---

## Por Qué Fallan las Capturas de Pantalla

Capturar un SVG desde el navegador o una app de diseño genera tres problemas inmediatos:

1. **Pérdida del canal alfa**: el fondo del lienzo se fusiona con el icono y arruina la transparencia.
2. **Escalado fraccional del sistema operativo**: pantallas al 125% o 150% suavizan en exceso los trazos de 1px.
3. **Márgenes inconsistentes**: el recorte manual rompe la alineación óptica entre iconos.

![Comparativa de nitidez al escalar PNG frente a SVG](/content/images/png-zoom-meme.jpg)
*Ampliar un PNG pequeño genera pixelación; rasterizar directamente desde la geometría SVG a 2x, 4x u 8x mantiene bordes perfectos.*

---

## Paso 1: Verifica `viewBox` y Dimensiones Explícitas

Antes de exportar, revisa la etiqueta raíz `<svg>`:

- **`viewBox`**: define el espacio lógico. Si sobra espacio vacío alrededor del dibujo, usa **Ajustar Bordes** en SVGDO para ajustar el cuadro delimitador automáticamente.
- **`width` y `height` numéricos**: algunos navegadores requieren dimensiones explícitas en píxeles para dibujar el SVG en un `<canvas>` sin errores.

---

## Paso 2: Elige la Escala DPI Adecuada (1x, 2x, 4x, 8x)

| Destino | Escala Recomendada | Salida (desde SVG 64×64) |
| --- | --- | --- |
| Web estándar / Correo clásico | **1x** | 64 × 64 px |
| Web Retina / macOS / iOS `@2x` | **2x** | 128 × 128 px |
| Móvil Alta Densidad / Redes | **4x** | 256 × 256 px |
| Impresión / Presentaciones / Tiendas | **8x** | 512 × 512 px |

Usa dimensiones enteras en píxeles para evitar desenfoque subpíxel en líneas rectas.

---

## Paso 3: Fondo Transparente vs Fondo Sólido

- **Fondo transparente**: ideal para iconos de aplicaciones, diapositivas y recursos UI sobre múltiples temas. Comprueba que no exista un `<rect>` blanco oculto detrás del dibujo.
- **Fondo blanco o personalizado**: recomendado para plataformas que no admiten canal alfa o al exportar en JPEG.

---

## Paso 4: Resuelve Fuentes, CSS Externo y `currentColor`

Al cargar un SVG como imagen aislada para rasterizarlo en Canvas, el navegador bloquea hojas CSS externas y fuentes web:

1. **Sustituye `currentColor`**: fuera del DOM de la página se vuelve negro por defecto. Cámbialo por un color HEX explícito desde el panel de **Paleta** en SVGDO.
2. **Estilos en línea**: convierte las reglas críticas a atributos (`fill`, `stroke`) o inclúyelas en un `<style>` interno.
3. **Convierte texto a trazados**: si usas tipografías personalizadas en `<text>`, conviértelas a `<path>` antes de rasterizar.

---

## Paso 5: Convierte 100% Localmente con SVGDO

![Panel local de exportación HD en SVGDO](/content/images/svg-to-png-panel.webp)
*Configura PNG, WebP o JPEG, fondo transparente o personalizado y escala 1x–8x directamente en memoria local.*

1. Sube tu archivo `.svg`, pega el código o elige un icono de la biblioteca.
2. Ajusta colores, recorta márgenes o limpia el código si lo necesitas.
3. Abre la pestaña **Exportar**, elige **PNG**, selecciona el fondo y la escala (**2x / 4x / 8x**), y haz clic en **Exportar PNG**.

---

### Lecturas Relacionadas

- ¿Dudas entre ambos formatos? Consulta [SVG vs PNG: Comparativa Técnica y Casos de Uso](/resources/svg-vs-png).
- Reduce el peso de tus vectores antes de publicarlos: [Guía de Optimización SVG](/resources/svg-optimization).
- Domina todas las herramientas del espacio de trabajo: [Guía Completa del Editor SVGDO](/resources/svg-editor-guide).
