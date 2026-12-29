# Animación de trazo SVG y morphing de trayectorias: guía práctica avanzada

En frontend suele repetirse la idea de que animar SVG se limita a girar iconos o cambiar colores al pasar el cursor.

En la práctica, muchas de las animaciones vectoriales que ves en la web (un logotipo que se traza al cargar la página, líneas de gráficos que avanzan siguiendo una curva o ilustraciones que aparecen conforme haces scroll) se construyen con dos técnicas concretas: el dibujo lineal con `stroke-dashoffset` y el morphing de trayectorias.

En nuestro artículo anterior sobre trampas habituales al animar SVG ya cubrimos detalles básicos como `transform-box: fill-box`. Aquí vamos directo al siguiente nivel: cómo funcionan estas dos técnicas por dentro, cómo implementarlas sin errores de cálculo y cómo mantener un rendimiento estable en dispositivos reales.

![Código de ejemplo de animación de trazo SVG](/content/images/svg-advanced-animation-1.jpg)
*La animación de trazo controla cuánto se muestra de una trayectoria en cada fotograma mediante valores precisos de `stroke-dashoffset`.*

## Cómo funciona la animación de trazo: revelar en lugar de dibujar

La idea detrás de esta técnica es contraintuitiva al principio. El navegador no está añadiendo segmentos nuevos a la línea fotograma a fotograma. En realidad, dibuja la línea completa desde el primer momento, la oculta con un patrón de guiones CSS y la va descubriendo poco a poco.

La primera propiedad que interviene es `stroke-dasharray`, que define longitudes alternas de trazo sólido y espacio vacío:

```
stroke-dasharray: 10, 5;   /* 10px de trazo + 5px de espacio, repitiendo */
stroke-dasharray: 20;      /* 20px de trazo + 20px de espacio (valor único = espacio igual) */
stroke-dasharray: 500;     /* 500px de trazo + 500px de espacio */
```

Si asignas a `stroke-dasharray` la longitud total exacta de la trayectoria, obtienes un único trazo sólido que cubre toda la línea, seguido de un espacio del mismo tamaño. Como ese espacio empieza justo donde termina la trayectoria, en pantalla ves una línea continua.

La segunda propiedad es `stroke-dashoffset`, que desplaza el punto de inicio del patrón de guiones:

```
stroke-dashoffset: 0;    /* El patrón comienza al principio → trazo completamente visible */
stroke-dashoffset: 500;  /* Patrón desplazado 500px hacia adelante → la parte sólida sale de la vista → ¡completamente invisible! */
```

Con JavaScript obtienes la longitud real del `<path>`, asignas ese mismo valor a `dasharray` y a `dashoffset` para ocultar el trazo, y luego animas `dashoffset` hasta `0`:

```javascript
// Obtener la longitud real de la trayectoria (esta es la base de toda la animación)
const path = document.querySelector('#my-line');
const length = path.getTotalLength();  // devuelve p. ej. 847.3

// Establecer estado inicial: toda la línea está "oculta"
path.style.strokeDasharray = length;
path.style.strokeDashoffset = length;
path.style.transition = 'stroke-dashoffset 2s ease-in-out';

// Disparar la animación: el offset va a cero → la línea parece "dibujarse"
requestAnimationFrame(() => {
  path.style.strokeDashoffset = 0;
});
```

Son tres líneas de lógica real, sin librerías externas. Como todo ocurre sobre una propiedad CSS estándar, puedes combinarla con `@keyframes`, con `transition`, con `requestAnimationFrame` para controlar fotograma a fotograma o con SMIL (`<animate>`).

### Por qué conviene usar getTotalLength()

A veces tienta estimar la longitud a ojo y escribir un número aproximado, como `stroke-dasharray: 800`. No funciona bien por dos motivos. Si el número es demasiado pequeño, la animación termina antes de completar la línea y queda cortada. Si es demasiado grande, queda un hueco residual que sigue desplazándose al final y genera un salto o parpadeo visual.

`getTotalLength()` devuelve la longitud de arco exacta en el sistema de coordenadas del SVG, incluyendo curvas Bézier. Por eso hace falta calcularla con JavaScript: CSS no tiene forma de medir la longitud arbitraria de un `<path>`.

En diseños responsive, si el SVG cambia de tamaño con el viewport, conviene recalcular en `resize`:

```javascript
window.addEventListener('resize', () => {
  const newLength = path.getTotalLength();
  path.style.strokeDasharray = newLength;
  path.style.strokeDashoffset = newLength;
});
```

![Animación SVG aplicada a visualización de datos](/content/images/svg-advanced-animation-2.jpg)
*En visualización de datos, las curvas que crecen y los gráficos que se completan suelen basarse en la coordinación de `stroke-dasharray` y `stroke-dashoffset`.*

## Tres formas de implementarla: CSS, JavaScript y SMIL

### CSS @keyframes puro: simple, pero con tamaño fijo

Si la longitud de la trayectoria es conocida y fija (por ejemplo, un logotipo a un tamaño concreto), puedes escribirla directamente en CSS:

```css
.logo-path {
  fill: none;
  stroke: #3b82f6;
  stroke-width: 2;
  stroke-linecap: round;        /* extremos redondeados */
  stroke-linejoin: round;       /* esquinas suaves */
  stroke-dasharray: 847;        /* longitud de la trayectoria (conocida de antemano) */
  stroke-dashoffset: 847;
  animation: draw-line 2s ease-in-out forwards;
}

@keyframes draw-line {
  to { stroke-dashoffset: 0; }
}
```

No olvides `forwards`: sin él, cuando termina la animación `dashoffset` vuelve a su valor inicial y la línea desaparece de golpe.

La ventaja de este método es que no depende de JavaScript y deja que el navegador gestione la animación directamente desde CSS. La desventaja es que la longitud queda fija en el código, así que falla si el SVG necesita adaptarse de forma responsive.

### JavaScript dinámico: la opción más flexible en producción

El enfoque con JavaScript es el estándar para proyectos en producción. Permite leer la longitud dinámicamente, lanzar la animación cuando lo necesites (al cargar, al entrar en el viewport o tras un clic) y coordinar los retrasos entre varias trayectorias.

Un caso habitual es encadenar varias líneas para simular escritura secuencial:

```javascript
const paths = document.querySelectorAll('.handwriting-path');
paths.forEach((path, index) => {
  const length = path.getTotalLength();
  path.style.strokeDasharray = length;
  path.style.strokeDashoffset = length;
  path.style.transition = `stroke-dashoffset 0.6s ${index * 0.15}s ease-out`;
  // Cada trayectoria retrasada index × 0.15s → las letras aparecen secuencialmente
});

// Una vez que todas las trayectorias están listas, dispararlas juntas
requestAnimationFrame(() => {
  paths.forEach(p => p.style.strokeDashoffset = '0');
});
```

Cada trazo arranca `0.15s` después del anterior, produciendo un recorrido continuo muy habitual en cabeceras y logotipos de marca.

### SMIL `<animate>`: nativo, pero obsoleto

SMIL (Synchronized Multimedia Integration Language) permite declarar animaciones directamente dentro del marcado SVG:

```html
<path d="M10,80 Q95,10 180,80" fill="none" stroke="#333" stroke-width="3"
      stroke-dasharray="200" stroke-dashoffset="200">
  <animate attributeName="stroke-dashoffset"
           from="200" to="0"
           dur="1.5s"
           fill="freeze"
           begin="0s" />
</path>
```

Su ventaja histórica era que la animación quedaba autocontenida en el propio archivo SVG, sin CSS ni JS externos. Funcionaba dentro de `<img>`, como fondo CSS o incluso en correos electrónicos.

El problema es el soporte actual: Chrome eliminó completamente el soporte SMIL en 2025. Safari y Firefox todavía lo mantienen, pero sin garantía de continuidad. Salvo que trabajes en un entorno cerrado muy concreto (como un logotipo animado en correo), no uses SMIL en proyectos nuevos.

![Animación SMIL sin soporte en Chrome](https://i.giphy.com/media/3o7TKzZUoKk4Sdkc1q.gif)
*Si pruebas una animación SMIL en Chrome, el gráfico simplemente no se mueve.*

## Casos prácticos: más allá de dibujar una sola línea

Con las dos propiedades anteriores controladas, es fácil adaptar el mismo patrón a componentes de interfaz reales.

### Anillo de progreso de carga

Es el ejemplo más habitual: un círculo que se llena del 0% al 100%. Solo tienes que fijar `stroke-dasharray` igual a la circunferencia y animar `stroke-dashoffset`:

```css
.progress-ring {
  fill: none;
  stroke: #3b82f6;
  stroke-width: 6;
  stroke-linecap: round;
  /* Circunferencia = 2πr = 2 × 3.14159 × 45 ≈ 282.7 */
  stroke-dasharray: 282.7;
  /* Offset inicial 282.7 → progreso 0%; offset 0 → progreso 100% */
  stroke-dashoffset: 282.7;
  transition: stroke-dashoffset 0.3s ease;
}
```

Luego calculas el desplazamiento según el porcentaje real:

```javascript
function setProgress(percent) {
  const circumference = 2 * Math.PI * 45;  // circunferencia del círculo
  const offset = circumference - (percent / 100) * circumference;
  ring.style.strokeDashoffset = offset;
  // percent=0   → offset=circumference → completamente vacío
  // percent=100 → offset=0              → anillo completo
}

setProgress(75);  // el anillo se llena al 75%
```

También puedes ajustar `stroke-linecap` según el estilo de la interfaz: `round` encaja mejor en componentes modernos con bordes suaves y `butt` en paneles técnicos o dashboards.

### Borde discontinuo en movimiento

El clásico efecto de "hormigas marchando" (como la selección de Photoshop) combina guiones cortos con un desplazamiento continuo de `stroke-dashoffset`:

```css
@keyframes marching-ants {
  to { stroke-dashoffset: -20; }  /* valor negativo → "fluye hacia adelante" */
}

.marching-border {
  stroke-dasharray: 10, 5;  /* 10px trazo + 5px espacio */
  animation: marching-ants 0.5s linear infinite;
}
```

Si cambias el valor final a `20`, el movimiento se invierte. Resulta útil para marcos de recorte de imagen, selección de áreas o límites resaltados en mapas.

### Animación de firma manuscrita

Para animar una firma en el hero o en un pie de página, cada trazo se convierte en una trayectoria SVG que se dibuja en orden.

El proceso habitual sigue cuatro pasos:
1. Convertir el texto o trazo en contornos (Outline Stroke) desde Illustrator o Figma.
2. Exportar a SVG asegurándote de que cada letra o trazo sea un `<path>` independiente.
3. Ordenar los `<path>` según la secuencia de escritura y medir la longitud de cada uno.
4. Encadenar los tiempos desde JavaScript para que un trazo empiece cuando termina el anterior.

En SVG estático la variación de presión se resuelve con la propia forma de la trayectoria. Al animar `stroke-dashoffset` solo puedes ajustar el grosor con `stroke-width`, así que puedes superponer un `@keyframes` para simular un inicio fino y un cuerpo más marcado:

```css
@keyframes write-with-pressure {
  0%   { stroke-dashoffset: var(--len); stroke-width: 1; }
  30%  { stroke-width: 3; }
  70%  { stroke-width: 3; }
  100% { stroke-dashoffset: 0; stroke-width: 1; }
}
```

Ese pequeño ajuste le da un acabado mucho más natural que un trazo de grosor uniforme.

## Path morphing: transformar una forma en otra

Mientras la animación de trazo controla qué parte de una línea es visible, el path morphing transforma la geometría en sí: un círculo que pasa a cuadrado, un triángulo que se convierte en flecha o una letra que muta en otra.

La técnica consiste en animar el atributo `d` de un elemento `<path>`.

Ese atributo define la forma mediante comandos: `M` para mover el cursor, `L` para línea recta, `C` para curva Bézier cúbica y `Q` para curva cuadrática. Si el estado inicial y el final comparten exactamente la misma estructura de comandos y el mismo número de puntos, el navegador interpola suavemente entre ambas cadenas.

### Animar el atributo d con CSS (con buen soporte en 2026)

Durante años, CSS solo permitía animar atributos de presentación (`fill`, `stroke`, `opacity`), no atributos geométricos como `d`. Desde 2024, los principales navegadores fueron incorporando soporte para animar `d` directamente en CSS:

```css
.morph-shape {
  /* Círculo → cuadrado → círculo */
  animation: morph 3s ease-in-out infinite alternate;
}

@keyframes morph {
  0% {
    d: path("M50,10 A40,40 0 1,1 49.9,10 Z");  /* círculo aproximado */
  }
  100% {
    d: path("M15,15 L85,15 L85,85 L15,85 Z");   /* cuadrado */
  }
}
```

La restricción más importante: ambas trayectorias deben tener exactamente el mismo número y tipo de comandos. Si una tiene 4 puntos y la otra 8, el navegador no lanza ningún error, pero el morphing no interpolará bien y producirá saltos o formas intermedias impredecibles.

### La regla de correspondencia de puntos

Imagina que quieres transformar un triángulo en una flecha. El triángulo necesita solo 3 vértices, pero la flecha requiere 7. Si los interpolas tal cual, el resultado fallará. La solución es añadir puntos extra en el triángulo superpuestos sobre vértices existentes: visualmente no cambia nada, pero ambas trayectorias pasan a tener la misma cantidad de comandos:

```
Triángulo (visualmente 3 puntos, realmente 8 para coincidir con la flecha):
M50,80 L85,20 L15,20 L15,20 L15,20 L15,20 L15,20 Z

Flecha (8 puntos):
M15,40 L50,15 L85,40 L70,40 L70,70 L30,70 L30,40 Z
```

Con la misma estructura de comandos, la transición sale limpia. En SVGDO puedes editar el atributo `d` directamente en la vista de código para revisar y cuadrar el número de puntos.

## Animación SVG vinculada al scroll

Vincular el progreso de un trazado al desplazamiento de la página es un recurso muy extendido porque permite que cada píxel de scroll controle el avance de la animación.

### Usar IntersectionObserver para vincular el scroll

`IntersectionObserver` no solo sirve para detectar de forma binaria si un elemento entra en pantalla. También expone `intersectionRatio` (la proporción visible del elemento), que puedes mapear directamente al `stroke-dashoffset`:

```javascript
const svgIllustration = document.querySelector('#animated-illustration');
const paths = svgIllustration.querySelectorAll('.draw-on-scroll');

// Inicializar parámetros de animación de trazo para todas las trayectorias
paths.forEach(path => {
  const len = path.getTotalLength();
  path.style.strokeDasharray = len;
  path.style.strokeDashoffset = len;
});

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    // entry.intersectionRatio: 0 (completamente oculto) → 1 (completamente visible)
    const progress = Math.min(1, Math.max(0, entry.intersectionRatio));

    paths.forEach(path => {
      const len = parseFloat(path.style.strokeDasharray);
      // Calcular dashoffset inversamente desde el progreso de scroll
      path.style.strokeDashoffset = len * (1 - progress);
    });
  });
}, {
  threshold: Array.from({ length: 101 }, (_, i) => i / 100)
  // Disparar callback cada 1% de cambio → la animación sigue el scroll suavemente
});

observer.observe(svgIllustration);
```

Así, al bajar por la página las líneas avanzan al ritmo del usuario, y al volver a subir retroceden. Funciona bien en páginas de producto, informes visuales y resúmenes anuales.

### Nota de rendimiento

Evita combinar un array de 101 thresholds con llamadas repetidas a `getTotalLength()` dentro de cada callback. Calcula todas las longitudes una sola vez al inicializar, guárdalas en un `Map` y en el evento de scroll haz únicamente la operación aritmética (`length * (1 - progress)`), sin volver a medir el DOM.

## Optimización de rendimiento

### Anima solo transform y opacity siempre que puedas

Para dibujar un fotograma, el navegador pasa por cinco etapas: JavaScript, Style, Layout, Paint y Composite.

- `transform` y `opacity` solo pasan por **Composite**, en el hilo del compositor GPU, evitando Layout y Paint.
- `stroke-dashoffset` dispara **Paint**, aunque evita Layout.
- Animar `width`, `height`, `top` o `left` fuerza las cinco etapas en cada fotograma, lo que penaliza mucho la fluidez.

En resumen práctico: usa `stroke-dashoffset` para dibujar trazos (solo Paint, asumible), `transform: translate() scale()` para mover o escalar (solo Composite), y evita animar propiedades de layout.

### Limita los elementos animados al mismo tiempo

Cincuenta animaciones CSS simultáneas pueden ir fluidas en tu equipo de desarrollo y caer en picado en un móvil de gama baja. Como referencia práctica, el límite suele rondar los 30 elementos animados a la vez, según la complejidad y el hardware.

Usa `IntersectionObserver` para animar solo lo que está visible en el viewport. Quita la clase de animación o páusala en los elementos que quedan fuera de pantalla: el usuario no los ve y ahorras recursos innecesarios.

### Usa will-change solo durante la animación

`will-change: stroke-dashoffset` avisa al navegador para preparar recursos de optimización antes de animar. El problema es que reserva una capa adicional de memoria GPU para cada elemento que lo tiene activo. Si lo aplicas a demasiados nodos de forma permanente, acabas empeorando el rendimiento.

Añádelo justo antes de lanzar la animación y retíralo al terminar:

```css
.animate-in {
  will-change: stroke-dashoffset;
  animation: draw-line 2s ease-out forwards;
}

.animate-done {
  will-change: auto;  /* liberar recursos GPU */
}
```

### Respeta prefers-reduced-motion

Quienes tienen sensibilidad al movimiento activan la opción de reducir movimiento en su sistema operativo. Conviene respetarla desde CSS:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

Fíjate en que no usamos `animation: none`, sino duraciones casi instantáneas. Así se mantiene el estado final de la información (por ejemplo, un anillo de progreso lleno) sin someter al usuario al desplazamiento visual.

Ten en cuenta un detalle importante: `@media (prefers-reduced-motion)` solo detecta la preferencia del usuario cuando el SVG está **inline** dentro del HTML. Si lo cargas con `<img src="animated-logo.svg">`, las media queries internas del SVG quedan aisladas en un sandbox y no leen la configuración de la página anfitriona. Para SVG animados relevantes en accesibilidad, insértalos inline.

## Qué técnica elegir según el caso

La herramienta adecuada depende del tipo de animación y del entorno:

| Escenario | Enfoque Recomendado | Justificación |
|------|------|------|
| Micro-interacciones hover en iconos | CSS transition | Cero peso de código, acelerado por GPU, sub-200ms |
| Animación de trazo para revelar logotipo | JS + stroke-dashoffset | Control de temporización flexible, longitudes de trayectoria responsive |
| Motion SVG narrativo por scroll | IntersectionObserver + JS | Progreso de scroll acoplado precisamente al progreso de animación |
| Líneas de tiempo complejas multi-trayectoria | WAAPI o GSAP | CSS @keyframes tiene dificultades con secuenciación compleja |
| SVG animado en correo electrónico | SMIL `<animate>` | Autocontenido, sin necesidad de CSS/JS externo |
| Animación compleja creada por diseñador | Lottie | Exportación directa desde After Effects, sin codificación manual |
| Animación decorativa de fondo de página | CSS @keyframes | Simple, acelerado por GPU, no ocupa el hilo principal |
| Gráficos dinámicos de visualización de datos | JS + requestAnimationFrame | Control preciso a nivel de fotograma y vinculación de datos |

Lo más habitual en proyectos reales es combinar dos o tres enfoques: CSS para microinteracciones, JavaScript para trazos dinámicos y GSAP o WAAPI cuando hay secuencias complejas.

## Probarlo en SVGDO

Si quieres probar estos patrones directamente, puedes hacerlo en el editor SVGDO (svgdo.com).

Importa un SVG exportado desde Figma o Illustrator, o pega tu código de trayectoria, y activa la vista dividida: a la izquierda ves el lienzo y a la derecha el código en vivo, así que cualquier cambio en `stroke-dasharray` o `stroke-dashoffset` se refleja al instante.

Para animación de trazo, el flujo básico es:
1. Seleccionar los `<path>` que quieres animar con `querySelectorAll` en la vista de código.
2. Ejecutar `getTotalLength()` desde la consola del navegador para obtener la longitud exacta de cada trayectoria.
3. Escribir esos valores en `stroke-dasharray` y `stroke-dashoffset`.
4. Definir tus `@keyframes` o `transition` en CSS.
5. Cambiar al modo de vista previa para comprobar tiempos y acabados.

Para path morphing, el resaltado de sintaxis del editor de código facilita comparar la estructura de comandos de dos cadenas `d` y verificar que el número de puntos coincide.

![Depuración de animación SVG en el navegador](/content/images/svg-advanced-animation-3.jpg)
*Vista de trabajo habitual: ajustar valores de `stroke-dashoffset` en el código y comprobar el avance del trazo en tiempo real.*

Con estas bases claras, la mejor forma de interiorizar la técnica es abrir un SVG real en SVGDO, medir sus rutas y ajustar el `stroke-dashoffset` hasta ver cómo responde cada curva.

---

### Guías relacionadas

- [Guía de animación SVG con CSS](/resources/svg-animation)
- [SVG interactivo con JavaScript](/resources/svg-js-interaction)
