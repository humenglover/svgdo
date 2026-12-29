# Cómo convertir SVG a PNG con fondo transparente y escala Retina

Si todavía estás decidiendo qué formato encaja mejor en tu proyecto, revisa primero nuestra comparativa en [SVG vs PNG: comparativa técnica y casos de uso](/resources/svg-vs-png). Esta guía va directa al proceso práctico para pasar un SVG que ya tienes a un PNG nítido y listo para producción, sin bordes borrosos, recortes raros ni pérdida de transparencia.

![Flujo para convertir SVG a PNG en Canvas](/content/images/convert-svg-png-meme.jpg)
*Evita las capturas de pantalla: rasterizar el SVG en un Canvas local da un PNG limpio y exacto.*

---

## Por qué fallan las capturas de pantalla

Hacer una captura de un SVG desde el navegador o desde una app de diseño suele dar tres problemas desde el primer momento:

1. Pérdida del canal alfa: el color de fondo del lienzo se funde con el icono y se pierde la transparencia.
2. Escalado fraccional del sistema operativo: en pantallas al 125% o 150%, los trazos de 1px se suavizan más de la cuenta y se ven borrosos.
3. Márgenes desiguales: recortar a mano rompe la alineación óptica cuando tienes varios iconos juntos.

![Comparativa de nitidez al escalar PNG frente a SVG](/content/images/png-zoom-meme.jpg)
*Agrandar un PNG pequeño pixela los bordes; rasterizar desde la geometría SVG a 2x, 4x u 8x mantiene las líneas limpias.*

---

## Paso 1: Revisa `viewBox` y las dimensiones explícitas

Antes de exportar, echa un vistazo a la etiqueta raíz `<svg>`:

- `viewBox`: define el área lógica de coordenadas. Si sobra espacio vacío alrededor del dibujo, usa Ajustar Bordes en SVGDO para ceñir el cuadro delimitador automáticamente.
- `width` y `height` numéricos: algunos navegadores necesitan dimensiones explícitas en píxeles para pintar el SVG en un `<canvas>` sin errores ni tamaños inesperados.

---

## Paso 2: Elige la escala DPI adecuada (1x, 2x, 4x, 8x)

| Destino | Escala Recomendada | Salida (desde SVG 64×64) |
| --- | --- | --- |
| Web estándar / Correo clásico | **1x** | 64 × 64 px |
| Web Retina / macOS / iOS `@2x` | **2x** | 128 × 128 px |
| Móvil Alta Densidad / Redes | **4x** | 256 × 256 px |
| Impresión / Presentaciones / Tiendas | **8x** | 512 × 512 px |

Usa siempre dimensiones enteras en píxeles. Así evitas el desenfoque subpíxel en líneas rectas y bordes finos.

---

## Paso 3: Fondo transparente frente a fondo sólido

- Fondo transparente: es la opción habitual para iconos de aplicaciones, diapositivas y recursos de interfaz que van sobre temas claros y oscuros. Asegúrate de que no haya un `<rect>` blanco escondido detrás del dibujo.
- Fondo blanco o personalizado: conviene en plataformas que no soportan canal alfa o cuando vas a exportar en JPEG.

---

## Paso 4: Resuelve fuentes, CSS externo y `currentColor`

Cuando el navegador carga un SVG como imagen aislada para rasterizarlo en Canvas, bloquea las hojas CSS externas y las fuentes web:

1. Sustituye `currentColor`: fuera del DOM de la página suele renderizarse en negro por defecto. Cámbialo por un color HEX explícito desde el panel de Paleta en SVGDO.
2. Usa estilos en línea: pasa las reglas necesarias a atributos (`fill`, `stroke`) o mételas dentro de un `<style>` interno en el propio archivo.
3. Convierte el texto a trazados: si dependes de tipografías personalizadas en etiquetas `<text>`, pásalas a `<path>` antes de rasterizar.

---

## Paso 5: Convierte el archivo en local con SVGDO

![Panel local de exportación en SVGDO](/content/images/svg-to-png-panel.webp)
*Elige PNG, WebP o JPEG, fondo transparente o personalizado y escala 1x–8x en memoria local, sin subir archivos a un servidor.*

1. Sube tu archivo `.svg`, pega el código o elige un icono de la biblioteca.
2. Ajusta colores, recorta márgenes o limpia el código si hace falta.
3. Abre la pestaña Exportar, elige PNG, selecciona el fondo y la escala (2x / 4x / 8x), y haz clic en Exportar PNG.

---

### Lecturas relacionadas

- ¿Dudas entre ambos formatos? Consulta [SVG vs PNG: comparativa técnica y casos de uso](/resources/svg-vs-png).
- Reduce el peso de tus vectores antes de publicarlos: [Guía de optimización SVG](/resources/svg-optimization).
- Revisa el resto de herramientas del espacio de trabajo: [Guía completa del editor SVGDO](/resources/svg-editor-guide).
