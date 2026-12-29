# Introducción a SVG: cuándo y por qué dejar atrás los iconos en PNG

En muchos proyectos frontend el problema no aparece con un error de Git ni con una caída en producción, sino al exportar recursos visuales. Es habitual ver logotipos, iconos pequeños y fondos con curvas simples exportados como PNG con fondo transparente.

En pantallas Retina o de alta densidad, esos iconos en PNG se ven ligeramente borrosos o con bordes dentados en móvil. El segundo problema llega en cuanto hay que implementar un modo oscuro o cambiar el color de un icono en estado `hover`: con PNG toca volver a pedirle al diseñador un nuevo paquete de imágenes para cada variante.

Si trabajas en frontend o diseño de interfaces, conviene tener claro cómo funciona SVG y en qué casos sustituye con ventaja a los mapas de bits.

![Diferencia entre la pixelación de un PNG al hacer zoom y la nitidez de un vector](/content/images/confused-math.gif)
*(Explicar por qué un PNG se pixela al ampliarlo es parte del día a día en cualquier equipo frontend)*

## Qué es un SVG realmente

Más allá de la sigla "Gráficos Vectoriales Escalables", la forma más práctica de entenderlo es esta: un SVG no guarda píxeles, sino instrucciones geométricas escritas en texto.

Cuando sacas una foto con el móvil y la guardas en JPG o PNG, el archivo almacena una cuadrícula de píxeles, cada uno con su color. Si amplías esa imagen 10 veces, la pantalla solo puede agrandar esos cuadrados y aparecen los bordes dentados. Eso es un mapa de bits (bitmap).

Un archivo SVG funciona distinto. Si lo abres en un editor de texto, verás código XML parecido a este:

```xml
<svg viewBox="0 0 100 100">
  <circle cx="50" cy="50" r="40" stroke="black" fill="red" />
</svg>
```

Ese bloque le indica al navegador que tome la coordenada `(50, 50)` como centro, dibuje un círculo de radio `40`, pinte el borde en negro y rellene el interior en rojo.

Como se basa en geometría, el navegador vuelve a calcular y dibujar la forma desde cero según el tamaño y la densidad de la pantalla, ya sea un portátil estándar o un visor de altísima resolución como el Vision Pro de Apple. Por eso sus bordes se mantienen nítidos a cualquier escala.

## Por qué conviene usarlo en la mayoría de las interfaces

Exportar un PNG parece más rápido al principio, pero en una aplicación web real los mapas de bits añaden peso y trabajo extra de mantenimiento.

### 1. Peso de archivo mucho menor

Un icono PNG 3x con transparencia puede ocupar fácilmente 10 KB, 20 KB o más. Si un panel de administración carga 100 iconos en la barra lateral, el usuario termina esperando por recursos que podrían pesar una fracción de eso.

El mismo icono en SVG suele resolverse con unas pocas líneas de texto. Al servirlo comprimido con Gzip o Brotli, lo normal es que se quede en unos cientos de bytes. Eso reduce el ancho de banda y acelera la carga inicial de la página.

### 2. Control directo del color con CSS

Si usas PNG para los iconos, el modo oscuro te obliga a mantener dos juegos de archivos (claro y oscuro), y otro más si necesitas un color distinto al pasar el ratón.

Con SVG, al ser código integrado en el documento, puedes cambiar su aspecto directamente desde CSS:

```css
/* Hacer que todos los iconos hereden el color del texto circundante */
.my-icon {
  fill: currentColor;
}

/* Convertirlo en un rosa intenso y agresivo al pasar el ratón */
.my-icon:hover {
  fill: #ff69b4;
  transform: scale(1.1);
}
```

Con esas reglas heredas el color del texto, añades transiciones y cubres el modo oscuro sin volver a exportar una sola imagen.

### 3. Posibilidades de animación e interacción

Cada elemento interno de un SVG (`<path>`, `<circle>`, `<rect>`) es un nodo del DOM. Eso te permite manipular formas concretas con CSS o JavaScript.

Un ejemplo típico es la animación de trazo de línea (line drawing animation), donde un contorno se dibuja de forma progresiva. Con un PNG eso no es viable porque no existen trazos independientes: solo tienes una matriz fija de píxeles a la que únicamente puedes aplicar opacidad o transformaciones generales.

![Resultado de una animación SVG funcionando en el navegador](/content/images/spongebob-rainbow.gif)
*(Ajustar el sistema de coordenadas lleva su tiempo, pero ver la animación corriendo bien compensa)*

## Qué tener en cuenta antes de usar SVG

SVG funciona muy bien para iconos, logotipos e ilustraciones sencillas, pero no está pensado para fotografías ni gráficos hiperdetallados. Si intentas convertir un render 3D con millones de degradados y efectos de iluminación a SVG, la herramienta generará miles o millones de polígonos. El archivo XML puede alcanzar decenas de megabytes y disparar el uso de CPU del navegador al renderizarlo.

También hay que revisar lo que sale de herramientas de diseño como Figma o Illustrator. Las exportaciones en bruto suelen incluir metadatos innecesarios, etiquetas `<g>` vacías y sistemas de coordenadas poco prácticos. Meter ese código tal cual en el repositorio engorda el bundle y complica cualquier animación posterior.

Conviene limpiar cada SVG antes de incorporarlo al proyecto. Para eso puedes usar SVGDO: funciona de forma local en el navegador, sin subir tu código a ningún servidor. Pegas el SVG exportado, ejecutas la optimización y ajustas el `viewBox` si hace falta para quedarte con un marcado limpio y fácil de mantener.

![Limpieza y optimización local de código SVG en SVGDO](/content/images/icon-workflow-demo.webp)
*(Código sin limpiar a la izquierda, SVG optimizado y listo para producción a la derecha en SVGDO)*

Para iconos de interfaz e ilustraciones simples, SVG ahorra peso, facilita el soporte de tema oscuro y te da control total desde CSS y JavaScript. Revisar y limpiar los archivos que ya tienes en PNG es una de las mejoras con mejor retorno en un proyecto web.

---

### Guías relacionadas

- [SVG vs PNG: comparativa técnica](/resources/svg-vs-png)
- [Buenas prácticas de SVG en desarrollo web](/resources/svg-in-web)
