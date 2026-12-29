# ¿SVG o PNG? Qué formato usar en cada caso en frontend

Cuando heredas un proyecto frontend, es habitual abrir la carpeta `assets` y encontrarse con formatos de imagen mezclados sin criterio.

Por un lado, muchos diseñadores y equipos recurren al PNG para todo: iconos, logotipos o simples líneas decorativas de fondo, todos exportados con transparencia. En una pantalla de inicio de sesión sencilla con texto y algunos iconos, eso se traduce en docenas de mapas de bits, una carga útil de varios megabytes y tiempos de espera innecesarios para quien navega con una conexión 4G.

En el extremo opuesto está el uso excesivo de SVG. Con la idea de que el formato vectorial siempre pesa menos, se exportan como SVG renders 3D con iluminación, sombras complejas y miles de degradados. El resultado es un archivo con decenas de miles de nodos `<path>` poligonales que obligan al navegador a hacer un trabajo de análisis y renderizado muy costoso, llegando a bloquear la pestaña.

![Comparación de formatos al exportar una fotografía como SVG](/content/images/confused-math.gif)
*(Exportar una fotografía o un render complejo como SVG suele generar archivos pesados y difíciles de renderizar.)*

Elegir bien entre SVG y PNG en 2026 no tiene mucho misterio si entiendes cómo funciona cada formato. Aquí tienes una guía práctica basada en escenarios reales de desarrollo web.

## Limitaciones del PNG en pantallas Retina de alta densidad

El PNG es un formato de mapa de bits con compresión sin pérdida que almacena el valor de cada píxel dentro de una matriz de ancho por alto. Es compatible con todos los navegadores y admite transparencias, por lo que sigue siendo la opción por defecto en muchos flujos de trabajo.

Sus dos principales problemas en la interfaz web son el escalado y la densidad de píxeles (High-DPI). Los móviles actuales suelen montar pantallas Retina de 3x o incluso 4x. Si exportas un icono de 24x24 píxeles en PNG y lo muestras en un iPhone 15 Pro Max, los bordes se verán pixelados y borrosos, casi como si tuvieran un desenfoque gaussiano.

Para evitarlo hay que exportar la versión 3x a 72x72 píxeles, lo que multiplica por 9 el peso del archivo. Si la página incluye cincuenta iconos similares, el número de peticiones y el peso total crecen rápido. Además, cualquier cambio de tema, como invertir el color del icono en modo oscuro, te obliga a exportar y mantener un nuevo juego de archivos PNG.

## Cuándo conviene usar gráficos vectoriales SVG

Para iconos de interfaz planos o de color sólido, logotipos y decoraciones basadas en líneas, la opción adecuada es SVG (Gráficos Vectoriales Escalables).

En lugar de guardar píxeles, un SVG almacena fórmulas matemáticas que indican al navegador qué trazos dibujar y con qué relleno. Eso permite escalarlo a cualquier tamaño, desde un icono pequeño hasta una valla publicitaria en Times Square, manteniendo bordes nítidos y un peso habitual de unos pocos KB. Además, puedes cambiar su color, su tamaño o animar cada trazo directamente con CSS.

## Límites del SVG: renders complejos y sobrecarga del DOM

Que el SVG sea ideal para iconos y logotipos no significa que sirva para cualquier imagen.

Como está basado en fórmulas matemáticas, cuanto más compleja es la escena, más largo y pesado se vuelve el archivo. Si fuerzas la exportación a SVG de un render 3D, una ilustración con texturas de ruido densas o una fotografía, el programa de diseño tiene que aproximar esos píxeles mediante miles o incluso millones de polígonos diminutos.

Un archivo así puede superar fácilmente varios megabytes y contener millones de líneas de código XML. Al renderizarlo, el navegador tiene que analizar todo ese XML y construir un árbol DOM enorme, lo que dispara el uso de la CPU y hace que los ventiladores del equipo trabajen a fondo.

![Un archivo SVG de 10 MB bloqueando el renderizado del navegador](/content/images/homer-bush.gif)
*(Un SVG de 10 MB con decenas de miles de nodos puede congelar la pestaña del navegador durante la carga.)*

Por eso la regla práctica es sencilla: si la imagen tiene transiciones de color complejas, iluminación y sombras detalladas, texturas de ruido densas o necesitas renderizarla por lotes con el máximo rendimiento, usa PNG. En matrices de píxeles complejas, un mapa de bits sigue siendo mucho más eficiente que un árbol vectorial.

## Cómo convertir SVG a PNG de alta resolución sin capturas de pantalla

A veces partes de una ilustración o un icono en SVG, pero el contexto te obliga a entregarlo en PNG. Ocurre, por ejemplo, al insertarlo en un editor de texto enriquecido antiguo que solo admite imágenes de mapa de bits, o al optimizar el renderizado por lotes dentro de un juego en Canvas.

Un error común es abrir el SVG en el navegador o en el programa de diseño y hacer una captura de pantalla. Ese método arrastra el color de fondo de la página y pierde nitidez por culpa del escalado de pantalla del sistema operativo.

Para resolver ese caso, en SVGDO incluimos un panel de conversión local con escalado continuo y exportación directa a PNG.

![Panel de exportación de SVG a PNG en SVGDO](/content/images/svg-to-png-panel.webp)
*(Conversión local de SVG a PNG mediante Canvas en el navegador, sin capturas de pantalla ni pérdida de transparencia.)*

Solo tienes que abrir el archivo SVG en SVGDO y elegir el multiplicador de Escala (Scale) en el panel de exportación de la derecha. Como el origen es vectorial, puedes seleccionar 1x, 4x o hasta 10x y el motor Canvas rasterizará en memoria un PNG nítido y con fondo transparente al instante.

Todo el proceso se ejecuta en tu propio navegador: sin anuncios y sin subir archivos internos o logotipos de clientes a servidores externos. Así puedes pasar de vectorial a mapa de bits cuando lo necesites, sin perder calidad ni tiempo en cada proyecto.

---

### Lecturas relacionadas

- Guía paso a paso con escalado 1x–8x y fondo transparente: [Guía práctica para convertir SVG a PNG](/resources/svg-to-png-guide).
- Prácticas recomendadas para integrar gráficos vectoriales en producción: [Mejores prácticas de SVG en desarrollo web](/resources/svg-in-web).
