# Interacción con SVG y JS: gráficos vectoriales con clic, arrastre y resaltado

Cuando te toca construir un gráfico interactivo (un mapa de topología de una sala de servidores, un plano de asientos de un teatro o un editor sencillo de pósteres en el navegador), lo primero que suele venir a la cabeza es usar Canvas o meter una librería pesada como Fabric.js o Konva.

Sin embargo, si solo necesitas detectar clics, arrastrar elementos y resaltar selecciones, SVG nativo con JavaScript plano resuelve el problema con mucho menos peso. No hay dependencias grandes ni contextos de renderizado aparte, porque un SVG insertado en la página forma parte del propio DOM.

Vamos a repasar cómo armar esa capa de interacción desde cero y cuáles son los detalles que suelen dar problemas al principio.

## SVG no es una imagen estática

Estamos acostumbrados a incrustar SVG como si fuera un archivo de mapa de bits: `<img src="logo.svg" />`. Cuando lo haces así, el navegador lo trata como una caja cerrada; no puedes consultar sus nodos internos ni escuchar un clic sobre una forma concreta.

Para interactuar con cada pieza, el primer paso es insertar el código SVG directamente en el HTML (inline):

```html
<div id="editor">
  <svg viewBox="0 0 800 600">
    <circle cx="100" cy="100" r="50" fill="red" />
    <path d="M..." fill="blue" />
  </svg>
</div>
```

Una vez dentro del árbol DOM, `<circle>` y `<path>` se comportan igual que un `<div>` o un `<button>`. Puedes seleccionarlos con `document.querySelector('circle')`, añadir listeners con `addEventListener` y aplicar estados hover con CSS. Toda la interactividad parte de aquí.

## Identificar elementos: asignar IDs propios al SVG

Si recibes un SVG complejo exportado desde Figma con cientos de trazados mezclados, lo normal es que muchos nodos no tengan `id` o arrastren nombres poco útiles como `Rectangle_12_copy`.

Para que tu código sepa exactamente qué elemento ha tocado el usuario, antes de montar el SVG en el contenedor conviene recorrer sus nodos y asignar un identificador único (por ejemplo, `data-editor-id`) solo a las etiquetas visibles: `path`, `rect`, `circle`, `ellipse`, `polygon` y `line`.

![Etiquetado de elementos SVG con el atributo data-editor-id](/content/images/interaction-code.png)

> **Ojo con las etiquetas internas:** no modifiques nada dentro de `<defs>`, `<clipPath>` o `<mask>`. Son definiciones auxiliares de renderizado, no figuras que el usuario deba arrastrar por el lienzo. Con `<g>` (grupos) también conviene tener cuidado, porque muchas propiedades `transform` se aplican al grupo completo y al arrastrar suele interesar mover todo el conjunto a la vez.

## Selección por clic: burbujeo de eventos y líneas finas

Como cada figura es un nodo DOM, escuchar un clic es tan directo como esto:

```javascript
element.addEventListener('pointerdown', (e) => {
  console.log('¡Fui seleccionado!', e.target);
});
```

Al probarlo en un caso real aparecen enseguida dos problemas habituales.

El primero es el burbujeo de eventos (event bubbling). Cuando haces clic en un trazado, el evento se dispara en ese `<path>`, sube al `<g>` padre y termina en el `<svg>` exterior. Como es muy común poner un listener en el `<svg>` para limpiar la selección al pinchar en un espacio vacío, si no llamas a `e.stopPropagation()` en la figura, el clic subirá al contenedor y deseleccionará el elemento en el mismo instante en que lo acababas de elegir.

El segundo problema son las líneas muy finas. En un trazado con `stroke-width="1"`, acertar con el ratón resulta incómodo. Una solución práctica en SVG es duplicar esa geometría con un trazado transparente (`stroke="transparent"`) y un grosor mayor (por ejemplo, `stroke-width="20"`) dedicado únicamente a capturar eventos del puntero.

![Ejemplo del mecanismo de selección y área de clic en SVG](/content/images/svg-interaction.png)

## Arrastre y coordenadas con getScreenCTM()

El patrón de arrastre es el de siempre: `pointerdown` guarda el punto inicial, `pointermove` calcula el desplazamiento (delta) y `pointerup` cierra la operación.

El fallo típico en SVG es sumar directamente la diferencia de píxeles del ratón en pantalla a los atributos `x` e `y` del elemento. En cuanto hay zoom o transformaciones, la figura deja de seguir al cursor.

Pasa porque el espacio de coordenadas de la pantalla y el del SVG no coinciden. El SVG tiene su propio `viewBox`, la página puede tener zoom y el elemento puede estar dentro de uno o varios grupos `<g>` con `transform: scale(0.5)`.

Para convertir correctamente ese desplazamiento necesitas `getScreenCTM()`, el método nativo que devuelve la matriz de transformación actual (Current Transform Matrix) entre el sistema de coordenadas interno del elemento y la pantalla:

```javascript
// Obtener la matriz de transformación del elemento actual
const ctm = element.getScreenCTM();
// Convertir la diferencia de pantalla a la diferencia real de coordenadas SVG
const svgDx = screenDx / ctm.a;
const svgDy = screenDy / ctm.d;
```

Esta es la base del motor de arrastre que usamos en [SVGDO](/es). Mientras apliques la matriz correcta, el elemento sigue al puntero sin importar qué nivel de anidamiento o zoom tenga el lienzo.

## Estados de resaltado con un cuadro delimitador

Cuando el usuario selecciona una figura, necesita una señal visual clara de qué está activo.

![Resaltado de una figura SVG seleccionada mediante cuadro delimitador](/content/images/clean-highlight-demo.png)

Cambiar directamente el `stroke` del elemento por un azul llamativo funciona a corto plazo, pero altera el diseño original y te obliga a guardar el color previo para restaurarlo al deseleccionar.

Suele ser mucho más limpio dibujar un cuadro delimitador (Bounding Box) por encima. Con `getBoundingClientRect()` puedes obtener las dimensiones y generar un `<rect>` dinámico sin relleno y con borde azul superpuesto al elemento. A partir de ahí, añadir cuatro pequeños tiradores en las esquinas para redimensionar es directo.

## Por dónde empezar

Todas estas interacciones se apoyan en APIs del DOM y en una matriz de transformación nativa del navegador. Antes de añadir una librería de gráficos pesada para un editor o un diagrama interactivo, merece la pena comprobar si con SVG nativo y unas pocas decenas de líneas de JavaScript ya cubres todo lo que necesitas.

---

### Guías relacionadas

- [Animación SVG avanzada y morphing](/resources/svg-advanced-animation)
- [Guía de filtros y efectos visuales SVG](/resources/svg-filters-and-effects)
