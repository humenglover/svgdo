# Cómo generar SVG limpios con IA y ajustarlos en un editor local

Cuando desarrollas frontend o escribes artículos técnicos, resolver las ilustraciones suele llevar más tiempo del que parece.

Cada vez que necesito un diagrama de arquitectura, un flujo sencillo o un gráfico de apoyo, aparecen los mismos problemas. Con bancos de imágenes cuesta dar con algo que encaje con el texto y hay que vigilar las licencias. Si lo dibujo desde cero, abrir Illustrator o Sketch para tres cajas y dos flechas es excesivo. Figma funciona bien para diseñar interfaces, pero su exportación a SVG suele traer grupos `<g>` innecesarios, posicionamiento absoluto y rutas redundantes que ensucian el marcado y aumentan el peso del archivo.

Escribir el SVG completamente a mano tampoco es práctico en cuanto pasas de lo básico. Un `<rect>` o un `<circle>` salen rápido, pero calcular curvas Bézier para flechas suaves o afinar degradados y sombras a ojo se vuelve lento muy pronto.

Con los modelos de lenguaje actuales que manejan bien el código y la geometría básica, como Claude y DeepSeek, un flujo más práctico es usar la IA para generar el borrador inicial del SVG y pasarlo después a SVGDO para ajustarlo con vista previa en tiempo real.

---

## Por qué un SVG funciona mejor que un mapa de bits en diagramas técnicos

Al pensar en generación de imágenes con IA, lo habitual es pensar en Midjourney, DALL-E o Stable Diffusion. Para ilustraciones artísticas o fotografía dan buenos resultados, pero en documentación técnica y sitios web que cuidan el rendimiento los mapas de bits arrastran tres limitaciones claras:

- Peso del archivo: un diagrama en alta resolución ocupa fácilmente cientos de KB o varios MB. Si un artículo lleva diez imágenes así, el tiempo de carga empeora notablemente.
- Difícil de editar: si una palabra sale mal escrita en una maqueta generada por Midjourney o quieres cambiar un botón de azul a verde, tienes que volver a generar toda la imagen y confiar en que el resto no cambie.
- Escalado limitado: según la densidad de píxeles de cada pantalla, una imagen rasterizada puede perder nitidez al ampliarse.

Un SVG evita esos tres problemas. Al ser texto plano, escala sin pérdida en cualquier pantalla y suele pesar muy poco: un diagrama bastante elaborado puede quedarse alrededor de 2 KB.

La duda habitual es si un modelo que ya escribe Python o React puede generar código SVG aprovechable. Antes no solía salir bien: los primeros modelos conocían la sintaxis, pero carecían de criterio espacial y devolvían elementos torcidos o texto montado sobre los bordes. Los modelos recientes manejan mejor el sistema de coordenadas, el atributo `viewBox`, las paletas de color y los espaciados básicos.

---

## Cómo pedir un buen borrador con prompts estructurados

Para obtener un SVG usable no sirve encadenar adjetivos como en Midjourney. Conviene redactar el prompt como si definieras una especificación técnica:

1. Rol: "Eres un desarrollador frontend especializado en visualización de datos y diseño de UI con 10 años de experiencia". Así orientas la respuesta hacia código ordenado y proporciones cuidadas.
2. Objetivo: "Dibuja un [diagrama de flujo de trabajo] usando código SVG puro".
3. Lienzo: "Configura el `viewBox` en `0 0 1000 400`. Usa un fondo blanco cálido o un degradado oscuro sobrio".
4. Restricciones: "No permitas que las formas y el texto se superpongan. Centra el texto con suficiente relleno (padding) y conecta los bloques con flechas discontinuas".
5. Salida: "Devuelve solo el código de la etiqueta `<svg>`, sin explicaciones y sin envolverlo en un bloque de código Markdown".

Con esa estructura en Claude o DeepSeek, en unos diez o quince segundos suele salir un SVG bastante limpio y bien indentado listo para revisar.

---

## Por qué sigue haciendo falta un editor SVGDO local

Copiar y pegar ese código directamente en producción rara vez funciona a la primera. El modelo no ve lo que dibuja: calcula posiciones a partir de probabilidades en texto. Por eso aparecen fallos pequeños muy concretos:

- Un rectángulo con `width` de `100` contiene un texto largo que se sale por los lados.
- La combinación de colores es válida en código, pero resulta demasiado estridente en pantalla.
- La etiqueta raíz trae dimensiones fijas como `<svg width="1000" height="400">`, lo que impide que se adapte bien en pantallas móviles.

Corregir cada detalle volviendo al chat suele salir caro. Si pides "haz la fuente del cuadro izquierdo un poco más pequeña", el modelo puede reescribir todo el archivo y desajustar la mitad derecha que ya estaba bien.

Ahí es donde entra SVGDO. La IA resuelve la parte pesada inicial: arma la estructura, los filtros de sombra (`feDropShadow`) y los degradados (`linearGradient`). El ajuste fino se hace en local, pegando el código en el panel izquierdo y mirando el resultado al instante en el derecho.

![Depuración y ajuste de un diagrama de flujo SVG en SVGDO](/content/images/ai-svg-generation-workflow.png)

En el ejemplo anterior, la primera versión tenía los tres rectángulos redondeados demasiado juntos. En vez de pedirle otra iteración al modelo, bastó con cambiar la coordenada `x` de la segunda forma de `400` a `500` en el editor de la izquierda. El bloque se movió 100 píxeles a la derecha al instante, sin tocar el resto del gráfico.

---

## Ejemplo práctico: una tarjeta estilo revista con SVG

Este flujo también sirve para piezas con más intención visual, como una portada tipo revista o periódico impreso para acompañar un resumen técnico. En lugar de buscar una plantilla en un banco de imágenes, se puede describir el diseño en el prompt:

> "Usa SVG para dibujar una tarjeta de presentación de funciones con estilo de revista. En la parte superior coloca texto Serif grande y en negrita que diga 'THE DAILY OBSERVER'. En el cuerpo principal incluye tres bloques rectangulares de alto contraste en colores distintos (amarillo claro, azul claro y rosa), con bordes sólidos oscuros y gruesos para simular una impresión".

Al pegar el resultado en SVGDO, se ve enseguida qué retocar. En este caso el amarillo original (`#eab308`) quedaba un poco apagado, así que lo cambié directamente a `#fef08a` y subí el `stroke-width` del borde de `1` a `3`. El ajuste se hace sobre la marcha y lleva menos tiempo que abrir un editor gráfico pesado.

![Ajuste en vivo de tipografía y color de una tarjeta estilo revista en SVGDO](/content/images/ai-svg-generation-newspaper-style.png)

Toda la tarjeta, con sombras, bordes y cuadrícula incluidos, sigue siendo un bloque de texto de menos de 2 KB. Si quieres comprobarlo, puedes inspeccionar el elemento en el navegador y revisar tanto el código como el tiempo de carga.

---

## Reconstrucción de diagramas a partir de una captura

Otro uso útil es reconstruir la estructura de un diagrama que tomas como referencia visual usando un modelo con visión, como la versión multimodal de Claude 3.5 Sonnet. Le pasas la captura con un prompt breve:

> "Analiza la distribución, la tipografía y la lógica de color de esta imagen, y reprodúcela 1:1 usando código SVG nativo".

El modelo descompone las formas geométricas y las conexiones y genera una versión en SVG con una estructura equivalente. Desde ahí, el paso final es llevar el código a SVGDO:

1. Pegas el SVG a la izquierda para validar que la composición se vea bien a la derecha.
2. Usas `Ctrl+F` para localizar los textos de referencia y sustituirlos por los tuyos.
3. Borras las etiquetas `<path>` de iconos que no necesites.

En menos de 3 minutos pasas de una imagen estática a un gráfico vectorial limpio, editable y adaptado a tu contenido, sin necesidad de retocar píxeles en Photoshop con el tampón de clonar.

---

## Qué papel cumple cada herramienta

Con este método el reparto de tareas queda claro: la IA se encarga de generar la estructura inicial y resolver el código repetitivo; el editor local sirve para revisar el resultado real, corregir coordenadas o colores sin romper el resto del archivo y dejar el SVG listo para producción.

Si quieres probarlo, genera un diagrama sencillo con tu modelo habitual, ábrelo en SVGDO y haz los últimos ajustes directamente sobre el código viendo cada cambio al momento.
