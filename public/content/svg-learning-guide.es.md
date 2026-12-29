# Guía práctica de SVG: del XML básico a las animaciones nativas

*Un recorrido directo por la sintaxis, las coordenadas y las animaciones nativas de SVG con ejemplos que se renderizan aquí mismo.*

Si trabajas en front-end o maquetas interfaces a menudo, es normal tener una relación ambigua con SVG. Por un lado, se ve nítido a cualquier resolución, suele pesar poco y se puede controlar con CSS y JavaScript. Por otro, abrir un archivo exportado y encontrarse un atributo `<path d="M... C... Z">` largo y sin contexto resulta difícil de leer a primera vista.

<div align="center">
  <img src="/content/images/angry-typing.gif" alt="Desarrollador frente a un archivo SVG complejo" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

En esta guía vamos a repasar las piezas principales de SVG desde cero, con código legible y el resultado renderizado justo debajo de cada bloque.

## 1. Qué es SVG y cuándo usarlo en lugar de PNG

SVG es, en esencia, un archivo XML. Igual que HTML, se abre en cualquier editor de texto y describe gráficos mediante etiquetas.

¿Por qué elegir SVG en lugar de PNG? Un PNG es una imagen de mapa de bits (rasterizada). Al ampliarlo, los píxeles se hacen visibles y los bordes pierden definición. SVG, en cambio, guarda instrucciones geométricas del tipo "dibuja un círculo de radio 5 en la coordenada (10,10)". Cada vez que cambias la escala, el navegador recalcula el trazo y lo dibuja con total nitidez.

Veamos cómo empezar con un lienzo mínimo.

### 1.1 Tu primer SVG

Este es el punto de partida más simple: un contenedor SVG vacío.

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <!-- Dibujaremos aqui -->
</svg>
```

**[Vista previa en vivo]**
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;"></svg>

Es un lienzo en blanco de 200 por 200 píxeles listo para añadir elementos.

---

## 2. Formas básicas en SVG

SVG incluye etiquetas predefinidas para las figuras geométricas más habituales.

### 2.1 Rectángulos con `<rect>`

La etiqueta `<rect>` dibuja rectángulos a partir de estos atributos:
- `x`, `y`: coordenadas de la esquina superior izquierda (en SVG el origen `(0,0)` está arriba a la izquierda)
- `width`, `height`: ancho y alto
- `fill`: color de relleno
- `rx`, `ry`: radio de las esquinas redondeadas

```html
<svg width="300" height="150" style="background: #f0f4f8; border-radius: 12px;">
  <rect x="50" y="25" width="200" height="100" rx="20" fill="#FF7F50" />
</svg>
```

**[Vista previa en vivo]**
<svg width="300" height="150" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <rect x="50" y="25" width="200" height="100" rx="20" fill="#FF7F50" />
</svg>

Con una sola etiqueta ya tienes un rectángulo naranja con esquinas redondeadas, mucho más directo que dibujar lo mismo en Canvas.

### 2.2 Círculos con `<circle>`

Para un círculo hacen falta tres atributos principales:
- `cx`, `cy`: coordenadas del centro (Center X, Center Y)
- `r`: radio (Radius)

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <circle cx="100" cy="100" r="60" fill="#4169E1" stroke="#FFD700" stroke-width="10" />
</svg>
```

*Nota: aquí se han añadido `stroke` (color del borde) y `stroke-width` (grosor del borde).*

**[Vista previa en vivo]**
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <circle cx="100" cy="100" r="60" fill="#4169E1" stroke="#FFD700" stroke-width="10" />
</svg>

Una vez entiendes el sistema de coordenadas del lienzo, colocar figuras básicas a mano es rápido y predecible.

<div align="center">
  <img src="/content/images/spongebob-rainbow.gif" alt="Ejemplo resuelto con formas básicas en SVG" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

### 2.3 Elipses (`<ellipse>`), líneas (`<line>`) y polígonos (`<polygon>`)

Estas tres etiquetas cubren el resto de formas simples:
- `ellipse` separa el radio en `rx` (horizontal) y `ry` (vertical).
- `line` solo pide un punto inicial `(x1, y1)` y uno final `(x2, y2)`.
- `polygon` recibe una lista de pares `points="x,y x,y x,y"` y los une cerrando la figura.

Aquí van las tres juntas en una misma escena:

```html
<svg width="400" height="200" style="background: #1e1e2f; border-radius: 12px;">
  <!-- Elipse -->
  <ellipse cx="80" cy="100" rx="50" ry="80" fill="#00FF7F" />
  
  <!-- Linea -->
  <line x1="160" y1="20" x2="240" y2="180" stroke="#FF1493" stroke-width="8" stroke-linecap="round" />
  
  <!-- Poligono (dibujamos un triangulo) -->
  <polygon points="320,20 270,180 370,180" fill="#00BFFF" />
</svg>
```

**[Vista previa en vivo]**
<svg width="400" height="200" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <ellipse cx="80" cy="100" rx="50" ry="80" fill="#00FF7F" />
  <line x1="160" y1="20" x2="240" y2="180" stroke="#FF1493" stroke-width="8" stroke-linecap="round" />
  <polygon points="320,20 270,180 370,180" fill="#00BFFF" />
</svg>

Con esto ya tienes la mayor parte del trabajo cotidiano en SVG. El siguiente paso es `<path>`, que es donde suelen aparecer los trazados más complejos.

---

## 3. Cómo leer y escribir `<path>`

Cuando exportas un icono desde Figma o cualquier herramienta vectorial, casi todo acaba convertido en etiquetas `<path>`. Esta etiqueta puede representar cualquier figura usando el atributo `d` (data).

El contenido de `d` es una secuencia de comandos de dibujo con una regla sencilla:
- Letra mayúscula: coordenadas absolutas (respecto al origen `0,0` del lienzo).
- Letra minúscula: coordenadas relativas (respecto a la posición actual del trazo).

### 3.1 Movimientos (M/m) y líneas (L/l)

- `M x y` (Move to): mueve el puntero a `(x,y)` sin dibujar nada.
- `L x y` (Line to): traza una línea recta desde el punto actual hasta `(x,y)`.
- `H x` / `V y`: traza una línea horizontal o vertical.
- `Z` / `z` (Close path): une el punto actual con el punto inicial para cerrar el contorno.

Con esos cuatro comandos podemos dibujar la silueta de una casa:

```html
<svg width="200" height="200" style="background: #282c34; border-radius: 12px;">
  <!--
    1. M 100 30 -> mover al vertice superior
    2. L 170 100 -> linea hasta el alero derecho
    3. L 150 100 -> retroceder un poco a la pared derecha
    4. L 150 170 -> bajar por la pared derecha
    5. L 50 170 -> linea hacia la izquierda (suelo)
    6. L 50 100 -> subir por la pared izquierda
    7. L 30 100 -> salir un poco hacia el alero izquierdo
    8. Z -> cerrar, volver al vertice
  -->
  <path d="M 100 30 L 170 100 L 150 100 L 150 170 L 50 170 L 50 100 L 30 100 Z" 
        fill="#E06C75" stroke="#ABB2BF" stroke-width="4" stroke-linejoin="round" />
</svg>
```

**[Vista previa en vivo]**
<svg width="200" height="200" style="background: #282c34; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 100 30 L 170 100 L 150 100 L 150 170 L 50 170 L 50 100 L 30 100 Z" 
        fill="#E06C75" stroke="#ABB2BF" stroke-width="4" stroke-linejoin="round" />
</svg>

Si sigues las coordenadas en orden, el atributo `d` deja de ser críptico y se lee como una lista de pasos geométricos.

### 3.2 Curvas de Bézier (C/Q) y arcos (A)

Para dibujar curvas se usan los comandos de Bézier y los arcos:
- `C x1 y1, x2 y2, x y` (curva de Bézier cúbica): utiliza dos puntos de control.
- `Q x1 y1, x y` (curva de Bézier cuadrática): utiliza un único punto de control.
- `A rx ry x-axis-rotation large-arc-flag sweep-flag x y` (arco): la opción con más parámetros.

Aquí dibujamos una hoja usando dos curvas cuadráticas `Q`:

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <!--
    M 50 150: punto de inicio abajo a la izquierda
    Q 50 50, 150 50: control en arriba a la izquierda (50,50), fin en arriba a la derecha (150,50)
    Q 150 150, 50 150: control en abajo a la derecha (150,150), fin vuelve a inicio (50,150)
  -->
  <path d="M 50 150 Q 50 50, 150 50 Q 150 150, 50 150" 
        fill="#98C379" stroke="#3E4451" stroke-width="4" />
</svg>
```

**[Vista previa en vivo]**
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 50 150 Q 50 50, 150 50 Q 150 150, 50 150" 
        fill="#98C379" stroke="#3E4451" stroke-width="4" />
</svg>

### 3.3 Ejemplo práctico: un logotipo completo

Combinando `<path>`, formas básicas y transformaciones podemos construir el logotipo del sitio:

```html
<svg width="120" height="120" viewBox="0 0 120 120" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- Linea de conexion principal (curva Bezier) -->
  <path d="M 22 58 C 45 90, 65 15, 95 35" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"></path>
  
  <!-- Modulo central naranja -->
  <rect x="42" y="65" width="12" height="12" rx="2" fill="#f97316" stroke="#1e293b" stroke-width="3"></rect>
  
  <!-- Nodos azules en los extremos -->
  <circle cx="22" cy="58" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <circle cx="95" cy="35" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  
  <!-- Icono de cursor del raton (combinacion y rotacion) -->
  <g transform="translate(68, 48) scale(2.4) rotate(-8)">
    <path d="M 0,0 L 0,14 L 3.5,10.5 L 6.5,17 L 9,15.5 L 6,9 L 10.5,9 Z" fill="#2dd4bf" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"></path>
  </g>
</svg>
```

**[Vista previa en vivo]**
<svg width="120" height="120" viewBox="0 0 120 120" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 22 58 C 45 90, 65 15, 95 35" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"></path>
  <rect x="42" y="65" width="12" height="12" rx="2" fill="#f97316" stroke="#1e293b" stroke-width="3"></rect>
  <circle cx="22" cy="58" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <circle cx="95" cy="35" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <g transform="translate(68, 48) scale(2.4) rotate(-8)">
    <path d="M 0,0 L 0,14 L 3.5,10.5 L 6.5,17 L 9,15.5 L 6,9 L 10.5,9 Z" fill="#2dd4bf" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"></path>
  </g>
</svg>

Cuando sabes combinar `<path>` con grupos y transformaciones, puedes montar y editar iconos complejos directamente en el código.

<div align="center">
  <img src="/content/images/mind-blown.gif" alt="Entendiendo cómo funciona el atributo path" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

---

## 4. El sistema de coordenadas y `viewBox`

Si alguna vez pegaste un SVG en otro proyecto y la figura apareció enorme, recortada o fuera de pantalla, casi siempre se debe a un desajuste con el sistema de coordenadas y el atributo `viewBox`.

### 4.1 Diferencia entre `width`/`height` y `viewBox`

En la etiqueta `<svg>` principal, `width` y `height` definen el espacio físico (viewport) que ocupa el gráfico en la página. Puedes pensarlo como el tamaño del marco en pantalla.

El atributo `viewBox="min-x min-y width height"` define el sistema de coordenadas interno del SVG. Es decir, qué región del dibujo se muestra dentro de ese marco y cómo se escala.

```html
<!-- El espacio fisico es 200x200, pero el sistema interno se mapea de 0 a 100 -->
<svg width="200" height="200" viewBox="0 0 100 100" style="background: #e2e8f0; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- En este sistema interno, dibujamos un rectangulo de 50x50 -->
  <!-- Como la coordenada maxima interna es 100, este rectangulo ocupa la mitad de la ventana fisica -->
  <rect x="0" y="0" width="50" height="50" fill="#3b82f6" />
</svg>
```

**[Vista previa en vivo]**
<svg width="200" height="200" viewBox="0 0 100 100" style="background: #e2e8f0; border-radius: 12px; display: block; margin: 20px auto;">
  <rect x="0" y="0" width="50" height="50" fill="#3b82f6" />
</svg>

Aunque el `rect` tiene `width="50"`, en pantalla ocupa 100 píxeles porque el `viewBox` escala 100 unidades internas a los 200 píxeles del contenedor. Mantener bien definido el `viewBox` es lo que hace que un icono escale de forma limpia en cualquier diseño responsivo.

---

## 5. Agrupación y reutilización: `<g>`, `<defs>` y `<use>`

Igual que en HTML extraes bloques repetidos en componentes, SVG tiene etiquetas específicas para agrupar y reutilizar geometría sin duplicar `<path>` enteros.

### 5.1 Agrupar elementos con `<g>`

La etiqueta `<g>` (Group) organiza el código y permite aplicar transformaciones (`transform`), colores u opacidad a todo el conjunto de una vez. En el logotipo del apartado 3.3 usamos `<g>` para trasladar, escalar y rotar el cursor como una sola unidad.

### 5.2 Reutilizar piezas con `<defs>` y `<use>`

`<defs>` (Definitions) funciona como un depósito de elementos reutilizables. Lo que declaras dentro no se pinta directamente en pantalla hasta que lo referencias con `<use>`.

Es muy útil para patrones repetitivos como rejillas, estrellas o marcadores:

```html
<svg width="300" height="150" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- Definimos un componente estrella -->
  <defs>
    <g id="star">
      <polygon points="10,0 13,7 20,7 15,12 17,20 10,15 3,20 5,12 0,7 7,7" fill="#FCD34D" />
    </g>
  </defs>

  <!-- Invocamos estrellas furiosamente, colocandolas en diferentes posiciones -->
  <use href="#star" x="30" y="30" transform="scale(1.5)" />
  <use href="#star" x="100" y="80" transform="scale(0.8)" />
  <use href="#star" x="150" y="20" transform="scale(2)" />
  <use href="#star" x="220" y="60" transform="scale(1.2)" />
  <use href="#star" x="260" y="100" />
</svg>
```

**[Vista previa en vivo]**
<svg width="300" height="150" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <g id="star">
      <polygon points="10,0 13,7 20,7 15,12 17,20 10,15 3,20 5,12 0,7 7,7" fill="#FCD34D" />
    </g>
  </defs>
  <use href="#star" x="30" y="30" transform="scale(1.5)" />
  <use href="#star" x="100" y="80" transform="scale(0.8)" />
  <use href="#star" x="150" y="20" transform="scale(2)" />
  <use href="#star" x="220" y="60" transform="scale(1.2)" />
  <use href="#star" x="260" y="100" />
</svg>

Así reduces bastante el tamaño del archivo y mantienes el mantenimiento centralizado en una sola definición.

---

## 6. Texto vectorial con `<text>` y `<textPath>`

SVG también soporta texto real. El contenido renderizado sigue siendo seleccionable por el usuario e indexable por buscadores, y además puede alinearse sobre cualquier trazado.

### 6.1 Texto básico

```html
<svg width="300" height="100" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- Nota: la coordenada y del texto es la linea base (baseline) -->
  <text x="150" y="55" font-size="32" font-family="sans-serif" font-weight="bold" fill="#ec4899" text-anchor="middle">
    Hello SVG Text!
  </text>
</svg>
```

**[Vista previa en vivo]**
<svg width="300" height="100" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <text x="150" y="55" font-size="32" font-family="sans-serif" font-weight="bold" fill="#ec4899" text-anchor="middle">
    Hello SVG Text!
  </text>
</svg>

### 6.2 Texto sobre un trazado

Con `<textPath>` puedes hacer que un texto siga cualquier `<path>` definido previamente. Lograr este efecto solo con CSS resulta mucho más complejo, mientras que en SVG se resuelve en pocas líneas.

```html
<svg width="300" height="150" style="background: #1e293b; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <!-- Definimos una trayectoria curva y le asignamos un ID -->
    <path id="curve" d="M 30 100 Q 150 20, 270 100" fill="transparent" stroke="#334155" />
  </defs>
  
  <!-- Dibujamos la curva para que veas la trayectoria -->
  <use href="#curve" />
  
  <!-- Hacemos que el texto siga la curva -->
  <text font-size="18" fill="#38bdf8" font-weight="bold">
    <textPath href="#curve" startOffset="50%" text-anchor="middle">
      Texto sexy siguiendo una curva
    </textPath>
  </text>
</svg>
```

**[Vista previa en vivo]**
<svg width="300" height="150" style="background: #1e293b; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <path id="curve" d="M 30 100 Q 150 20, 270 100" fill="transparent" stroke="#334155" />
  </defs>
  <use href="#curve" />
  <text font-size="18" fill="#38bdf8" font-weight="bold">
    <textPath href="#curve" startOffset="50%" text-anchor="middle">
      Texto sexy siguiendo una curva
    </textPath>
  </text>
</svg>

---

## 7. Degradados y filtros

Más allá de los colores planos, SVG admite degradados, desenfoques y composición mediante filtros nativos.

### 7.1 Degradado lineal con `<linearGradient>`

Igual que los símbolos reutilizables, los degradados se declaran en `<defs>` y se referencian con `url(#id)`.

```html
<svg width="300" height="120" style="background: #f8fafc; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <linearGradient id="cyberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ec4899" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
  </defs>
  
  <!-- Aplicamos el degradado al atributo fill del rectangulo redondeado -->
  <rect x="20" y="20" width="260" height="80" rx="40" fill="url(#cyberGradient)" />
  
  <text x="150" y="65" font-size="24" font-weight="bold" fill="#ffffff" text-anchor="middle">
    Cyberpunk Gradient
  </text>
</svg>
```

**[Vista previa en vivo]**
<svg width="300" height="120" style="background: #f8fafc; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <linearGradient id="cyberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ec4899" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
  </defs>
  <rect x="20" y="20" width="260" height="80" rx="40" fill="url(#cyberGradient)" />
  <text x="150" y="65" font-size="24" font-weight="bold" fill="#ffffff" text-anchor="middle">
    Cyberpunk Gradient
  </text>
</svg>

### 7.2 Efecto de brillo con `<filter>`

Combinando `<feGaussianBlur>` y `<feMerge>` puedes crear un efecto de brillo tipo neón directamente en el SVG.

```html
<svg width="300" height="150" style="background: #0f172a; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <!-- Definimos el filtro de resplandor -->
    <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
      <!-- Aplicamos desenfoque gaussiano a la figura original -->
      <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur1" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur2" />
      
      <!-- Fusionamos la figura original con los resultados del desenfoque -->
      <feMerge>
        <feMergeNode in="blur2" />
        <feMergeNode in="blur1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  
  <!-- Dibujamos un texto resplandeciente -->
  <text x="150" y="85" font-size="36" font-weight="900" font-family="monospace" fill="#22d3ee" text-anchor="middle" filter="url(#neonGlow)">
    NEON
  </text>
</svg>
```

**[Vista previa en vivo]**
<svg width="300" height="150" style="background: #0f172a; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur1" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur2" />
      <feMerge>
        <feMergeNode in="blur2" />
        <feMergeNode in="blur1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  <text x="150" y="85" font-size="36" font-weight="900" font-family="monospace" fill="#22d3ee" text-anchor="middle" filter="url(#neonGlow)">
    NEON
  </text>
</svg>

---

## 8. Animación nativa con SMIL

Además de CSS y JavaScript, SVG incluye su propio sistema declarativo de animación: SMIL (Synchronized Multimedia Integration Language).

### 8.1 Rotación y cambio de estado con `<animateTransform>` y `<set>`

Este ejemplo dibuja un sol que gira de forma continua y cambia de color al pasar el ratón por encima, usando únicamente `<animateTransform>` y `<set>` sin una sola línea de CSS.

```html
<svg width="200" height="200" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <g>
    <path d="M 100 20 L 100 180 M 20 100 L 180 100 M 45 45 L 155 155 M 45 155 L 155 45" 
          stroke="#FFD700" stroke-width="8" stroke-linecap="round" />
    <circle cx="100" cy="100" r="40" fill="#FFD700">
      <set attributeName="fill" to="#FF4500" begin="mouseover" end="mouseout" />
    </circle>
    <animateTransform attributeName="transform" type="rotate" from="0 100 100" to="360 100 100" dur="10s" repeatCount="indefinite" />
  </g>
</svg>
```

**[Vista previa en vivo (pasa el ratón sobre el sol)]**
<svg width="200" height="200" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <g>
    <path d="M 100 20 L 100 180 M 20 100 L 180 100 M 45 45 L 155 155 M 45 155 L 155 45" 
          stroke="#FFD700" stroke-width="8" stroke-linecap="round" />
    <circle cx="100" cy="100" r="40" fill="#FFD700">
      <set attributeName="fill" to="#FF4500" begin="mouseover" end="mouseout" />
    </circle>
    <animateTransform attributeName="transform" type="rotate" from="0 100 100" to="360 100 100" dur="10s" repeatCount="indefinite" />
  </g>
</svg>

Todo ocurre dentro del propio archivo SVG, sin librerías externas.

### 8.2 Animación de trazo con `stroke-dasharray` y `stroke-dashoffset`

Una de las animaciones más comunes en SVG es simular que una línea se dibuja progresivamente. Funciona con dos propiedades:
- `stroke-dasharray`: convierte el borde en una línea discontinua. Si usas un valor igual o mayor que la longitud del trazado, obtienes un único tramo continuo seguido de un espacio vacío de la misma longitud.
- `stroke-dashoffset`: desplaza el punto donde empieza ese tramo. Al animar su valor, aparece el efecto de dibujo progresivo.

```html
<svg width="300" height="150" style="background: #000; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- Una curva sinusoidal sexy -->
  <path d="M 20 75 Q 70 20, 150 75 T 280 75" fill="transparent" stroke="#00FFFF" stroke-width="6" stroke-linecap="round" stroke-dasharray="600" stroke-dashoffset="600">
    <animate attributeName="stroke-dashoffset" values="600;0;600" dur="4s" repeatCount="indefinite" />
  </path>
</svg>
```

**[Vista previa en vivo]**
<svg width="300" height="150" style="background: #000; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 20 75 Q 70 20, 150 75 T 280 75" fill="transparent" stroke="#00FFFF" stroke-width="6" stroke-linecap="round" stroke-dasharray="600" stroke-dashoffset="600">
    <animate attributeName="stroke-dashoffset" values="600;0;600" dur="4s" repeatCount="indefinite" />
  </path>
</svg>

### 8.3 Movimiento sobre una trayectoria con `<animateMotion>`

Para mover un elemento a lo largo de una curva no hace falta escribir cálculos de posición en JavaScript. `<animateMotion>` vinculado con `<mpath>` lo resuelve de forma declarativa.

```html
<svg width="300" height="150" style="background: #f0fdf4; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- Dibujamos la trayectoria como referencia -->
  <path id="motionPath" d="M 20 75 Q 150 -50, 280 75 Q 150 200, 20 75" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5,5" />
  
  <!-- Este punto se movera a lo largo de la trayectoria -->
  <circle r="8" fill="#10b981">
    <animateMotion dur="3s" repeatCount="indefinite">
      <mpath href="#motionPath" />
    </animateMotion>
  </circle>
</svg>
```

**[Vista previa en vivo]**
<svg width="300" height="150" style="background: #f0fdf4; border-radius: 12px; display: block; margin: 20px auto;">
  <path id="motionPath" d="M 20 75 Q 150 -50, 280 75 Q 150 200, 20 75" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5,5" />
  <circle r="8" fill="#10b981">
    <animateMotion dur="3s" repeatCount="indefinite">
      <mpath href="#motionPath" />
    </animateMotion>
  </circle>
</svg>

---

## 9. Siguientes pasos con SVG

Con este recorrido has cubierto desde el lienzo básico y las figuras geométricas hasta las curvas de Bézier, el escalado con `viewBox`, la reutilización mediante `<defs>` y `<use>`, el texto sobre curvas, los degradados, los filtros y las animaciones SMIL.

Todo lo anterior funciona de forma nativa en el navegador, sin añadir librerías de animación de cientos de kilobytes. A partir de aquí, lo más práctico es abrir un icono real en tu editor o en SVGDO, inspeccionar cómo está estructurado cada `<path>` y probar cambios directamente sobre el código.

<div align="center">
  <img src="/content/images/cat-typing.gif" alt="Practicando código SVG" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>
