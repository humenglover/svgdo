# Problemas comunes al animar SVG con CSS y cómo resolverlos

Si alguna vez intentaste animar un icono de carga dentro de un SVG y terminó girando alrededor de la esquina superior izquierda de la pantalla en lugar de hacerlo sobre su propio centro, ya conoces el problema más habitual al pasar de HTML a SVG.

![Situación habitual al depurar transformaciones CSS en SVG](/content/images/this-is-fine-css.gif)
*(Depurar transformaciones en nodos SVG suele empezar cuando un elemento se comporta distinto que en HTML).*

Con HTML estándar, aplicar `@keyframes` y `transform: rotate(360deg)` a un `div` o un `span` funciona sin sorpresas. En cambio, cuando animas nodos internos de un SVG, como un `<path>` o un `<circle>` de forma independiente, entran en juego reglas de coordenadas distintas.

Aquí tienes los problemas más frecuentes al trabajar con animaciones SVG y las soluciones concretas para resolverlos en CSS sin depender de librerías innecesarias.

## Por qué usar CSS puro en lugar de JavaScript para animar SVG

Manipular el DOM con JavaScript en cada fotograma para animar un SVG sobrecarga el hilo principal y complica el mantenimiento del código. En pantallas actuales que llegan a tasas de refresco de 120Hz, conviene apoyarse en la aceleración por hardware de la GPU para mantener la fluidez.

Para la mayoría de las animaciones de interfaz (rotaciones, desplazamientos, cambios de opacidad o trazados sencillos), controlar los SVG en línea con CSS puro resulta más ligero, legible y predecible.

## Cómo corregir el origen de rotación en nodos SVG

El fallo clásico ocurre al rotar un elemento interno de un SVG: en lugar de girar sobre sí mismo, describe una órbita amplia alrededor de una esquina.

En HTML, la propiedad `transform-origin` toma por defecto el centro del propio elemento (`50% 50%`). En SVG, la mayoría de los navegadores (con Safari especialmente estricto en este punto) fijan por defecto el origen de transformación en la esquina superior izquierda `(0, 0)` de todo el lienzo SVG. Por eso el gráfico gira tomando como pivote el origen global y no su propio centro.

Para que el navegador calcule el centro respecto a la figura concreta, hay que añadir `transform-box: fill-box;` junto a `transform-origin`:

```css
.spin-gear {
  transform-origin: center center;
  /* ¡PRESTA ATENCIÓN! Esta es la propiedad salvavidas de nivel dios */
  transform-box: fill-box;
  animation: spin 2s linear infinite;
}
```

Con `transform-box: fill-box;`, el navegador usa el cuadro delimitador (Bounding Box) del propio nodo como referencia para aplicar el centro de transformación, ignorando las dimensiones totales del lienzo. Estas dos propiedades juntas evitan el desplazamiento lateral al rotar o escalar cualquier forma interna.

## Animación de dibujo de línea con `stroke-dasharray`

Otro efecto muy útil para iconos, gráficos de estado o transiciones de carga es el dibujo progresivo de una línea. Aunque a primera vista pueda parecer trabajo para Canvas o WebGL, en SVG se resuelve únicamente con CSS usando las propiedades de línea discontinua del trazo.

La lógica sigue tres pasos sencillos. Imagina un trazo de 1000 píxeles de longitud:

1. Con `stroke-dasharray: 1000;` conviertes el borde en un patrón discontinuo donde el segmento visible mide 1000 píxeles y el hueco siguiente también mide 1000 píxeles.
2. Con `stroke-dashoffset: 1000;` desplazas ese patrón 1000 píxeles hacia atrás, de modo que en la zona visible solo queda el hueco y la línea deja de verse.
3. Mediante una animación CSS, reduces `stroke-dashoffset` desde 1000 hasta 0 para que el segmento sólido vuelva a ocupar su lugar de forma progresiva.

El resultado se implementa con muy pocas líneas:

```css
.magic-line {
  stroke-dasharray: 1000;
  stroke-dashoffset: 1000;
  animation: draw-line 3s ease-in-out forwards;
}

@keyframes draw-line {
  to {
    stroke-dashoffset: 0;
  }
}
```

A medida que avanza el `@keyframes`, el trazo visible entra en el área del gráfico y produce el efecto de una línea dibujándose en tiempo real.

## Limpia la estructura del SVG antes de animarlo

Un CSS bien escrito no compensa un SVG mal estructurado. Cuando el archivo exportado desde una herramienta de diseño arrastra coordenadas desordenadas y siete u ocho capas de etiquetas `<g>` innecesarias anidadas, el navegador tiene más trabajo en cada fotograma y la animación puede sufrir tirones.

Antes de animar un recurso en producción, conviene limpiar el código y revisar su jerarquía. Puedes hacerlo directamente en el navegador con SVGDO, que procesa los archivos en local sin subirlos a terceros ni introducir latencia de red:

![Limpieza y edición de SVGs en local con SVGDO](/content/images/icon-workflow-demo.webp)
*(Flujo de trabajo en local: editas a la izquierda y obtienes el código limpio al instante a la derecha).*

Usando la vista dividida de SVGDO puedes eliminar metadatos superfluos, simplificar grupos redundantes y ajustar el `viewBox` antes de pasar el archivo a tu hoja de estilos. Con un marcado limpio y `transform-box: fill-box;` bien configurado, las animaciones CSS mantienen los 60 FPS de forma mucho más estable.

---

### Lecturas relacionadas

- Técnicas avanzadas de trazado y transformación: [Guía avanzada de animación SVG: trazo y morphing](/resources/svg-advanced-animation).
- Limpieza de nodos para mantener 60 FPS constantes: [Guía de optimización SVG](/resources/svg-optimization).
