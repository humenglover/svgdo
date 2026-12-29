# Filtros y efectos SVG avanzados en el navegador

Cuando trabajas con CSS durante años, tarde o temprano chocas con una limitación práctica: resolver efectos visuales complejos en la web suele llevar a soluciones poco limpias. A menudo terminamos apilando varias declaraciones de `box-shadow` para simular un brillo, o le decimos al equipo de diseño que una fusión líquida no se puede hacer con CSS y toca exportar un GIF pesado o recurrir a Canvas con su impacto en rendimiento.

Una alternativa directa que suele pasar desapercibida en las especificaciones web son los filtros SVG.

En lugar de limitarse a primitivas vectoriales básicas, los filtros SVG ofrecen un pipeline declarativo de procesamiento de imágenes dentro del propio navegador, parecido a trabajar por nodos en herramientas de edición gráfica. Se definen en pocos KB de código, no requieren descargar imágenes externas y se componen sobre el DOM existente.

En esta guía vamos a ver cuatro filtros prácticos sin rodeos ni teoría innecesaria de las especificaciones del W3C. Puedes probarlos y ajustar sus valores directamente en [SVGDO](/es/), nuestro editor online.

---

## 1. Brillo de neón realista sin depender de `box-shadow`

El recurso más habitual para un efecto de neón es `box-shadow: 0 0 10px #f00`, pero el resultado suele verse plano y poco natural, como una mancha difusa alrededor del elemento. La luz real se dispersa en capas con distintos radios de caída.

En SVG puedes replicar esa dispersión superponiendo varios `<feGaussianBlur>` con valores crecientes de `stdDeviation` y combinándolos con `<feMerge>`:

![Ejemplo de filtro de brillo de neón en SVG](/content/images/filter-neon.png)

```xml
<filter id="neon-glow" x="-50%" y="-50%" width="200%" height="200%">
  <!-- Crear tres capas de desenfoque de diferentes intensidades -->
  <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="blur1" />
  <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur2" />
  <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur3" />
  
  <!-- Combinarlas juntas con el gráfico original en la parte superior -->
  <feMerge>
    <feMergeNode in="blur3" />
    <feMergeNode in="blur2" />
    <feMergeNode in="blur1" />
    <feMergeNode in="SourceGraphic" />
  </feMerge>
</filter>
```

Ten en cuenta los atributos `x="-50%"`, `y="-50%"`, `width="200%"` y `height="200%"` en `<filter>`. Si los omites, el navegador recortará el desenfoque al cuadro delimitador ajustado del elemento original. Es el fallo más común al empezar con filtros SVG. Puedes pegar este bloque en SVGDO, modificar los parámetros en el panel izquierdo y ver cómo responde el halo en tiempo real a la derecha.

---

## 2. Efecto gooey (fusión líquida)

El efecto gooey hace que dos formas cercanas se unan como gotas de líquido. Con CSS puro es muy difícil conseguir un borde limpio.

![Ejemplo de efecto gooey en SVG](/content/images/filter-gooey.png)

La técnica se apoya en dos pasos sencillos: primero, `feGaussianBlur` desenfoca los bordes para que las figuras se superpongan en la zona difusa; después, `feColorMatrix` aumenta de forma agresiva el contraste del canal alfa para convertir los píxeles semitransparentes en bordes sólidos:

```xml
<filter id="gooey">
  <!-- Paso 1: Desenfoque Fuerte -->
  <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
  <!-- Paso 2: Purificar brutalmente el canal Alfa -->
  <feColorMatrix in="blur" mode="matrix" values="
    1 0 0 0 0  
    0 1 0 0 0  
    0 0 1 0 0  
    0 0 0 20 -9" result="gooey" />
  <!-- Paso 3: Superponer el gráfico original para mantener los colores nítidos -->
  <feBlend in="SourceGraphic" in2="gooey" operator="atop" />
</filter>
```

La parte clave está en `20 -9` en la última fila de la matriz: multiplica el valor alfa por 20 y le resta 9. Ese corte elimina el degradado semitransparente y deja un contorno definido que simula la tensión superficial de un líquido.

---

## 3. Efecto glitch con ruido y desplazamiento

Para un efecto glitch estilo cyberpunk, escribir shaders en Canvas suele ser excesivo y armarlo con `clip-path` en CSS resulta difícil de mantener.

Con SVG basta combinar `<feTurbulence>` para generar un patrón de ruido en bandas horizontales y `<feDisplacementMap>` para desplazar los píxeles del gráfico original según ese ruido:

![Ejemplo de efecto glitch en SVG](/content/images/filter-glitch.png)

```xml
<filter id="glitch">
  <!-- Generar ruido de rayas de alta frecuencia -->
  <feTurbulence type="fractalNoise" baseFrequency="0.05 0.95" numOctaves="1" result="noise" />
  <!-- Aplastar más el ruido -->
  <feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 3 -1" result="band" />
  <!-- El paso central: Usar el ruido para distorsionar horizontalmente el gráfico original -->
  <feDisplacementMap in="SourceGraphic" in2="band" scale="30" xChannelSelector="R" yChannelSelector="G" />
</filter>
```

Si pruebas este fragmento en SVGDO y varías el valor de `scale="30"`, puedes controlar al instante la intensidad del desplazamiento horizontal.

---

## 4. Textura de papel sin cargar archivos JPG

Cuando un diseño pide un fondo con grano de papel o una superficie rugosa, lo normal es recibir una imagen rasterizada que puede rondar los 2MB. Eso penaliza la carga de la página y pierde nitidez en pantallas Retina.

Con el ruido Perlin que genera `<feTurbulence>`, puedes construir una textura de papel continua y sin pixelación en tres nodos SVG:

![Ejemplo de textura de papel generada con filtro SVG](/content/images/filter-paper.png)

```xml
<filter id="paper-texture">
  <!-- Generar ruido granular denso -->
  <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="5" result="noise" />
  <!-- Reducir la opacidad del ruido para que no sea demasiado sucio -->
  <feColorMatrix type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0.15 0" result="coloredNoise" />
  <!-- Mezclarlo con el fondo usando multiplicar -->
  <feBlend mode="multiply" in="SourceGraphic" in2="coloredNoise" />
</filter>
```

---

## Rendimiento y depuración

Aunque los filtros SVG son muy flexibles, conviene no abusar de ellos. El navegador tiene que calcular cada primitiva y, en especial con desenfoques grandes o animaciones continuas, el coste de GPU sube rápido.

También merece la pena aislar y ajustar los filtros en un editor dedicado en lugar de editar atributos a ciegas dentro de un proyecto grande. Cuando necesites calibrar un filtro, abre [SVGDO](/es/), pega el XML a la izquierda y comprueba el resultado al momento en la vista previa de la derecha antes de llevarlo a producción.

---

### Guías relacionadas

- [Guía de animación SVG con CSS](/resources/svg-animation)
- [Ingeniería de rendimiento SVG](/resources/svg-performance-engineering)
