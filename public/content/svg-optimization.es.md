# Guía de optimización de SVG: cómo reducir el tamaño sin romper los gráficos

Más de una vez te habrá pasado: alguien de diseño te manda por Slack un archivo llamado `icon-home-final-v3.svg`, miras cuánto pesa y te encuentras con 5 MB.

![Reacción habitual al recibir un SVG de 5 MB](/content/images/designer-svg-meme.jpg)
*Cuando un icono sencillo llega exportado como un SVG de 5 MB.*

Lo añades al proyecto, recargas la página y el hilo principal del navegador se queda congelado unos 2 segundos. Abres el archivo para ver qué pasa y encuentras miles de líneas de metadatos generados por Adobe Illustrator, capas de boceto ocultas y hasta un mapa de bits de 4 MB incrustado en Base64.

Un SVG es código de texto plano. Meter en producción los archivos tal como salen de la herramienta de diseño penaliza el tiempo de carga y el renderizado. Aquí tienes qué es lo que suele inflar un SVG y cómo limpiarlo de forma sistemática.

---

## Por qué un SVG acaba pesando tanto

Cuando abres el código de una simple lupa de búsqueda y ves cientos de líneas, el problema casi siempre viene de los mismos tres sitios:

1. Metadatos del software de diseño: para poder reabrir el archivo y seguir editándolo, programas como Illustrator o Sketch guardan etiquetas propias dentro del SVG exportado, como `<i:pgf>`, `<metadata>` o `id="Layer_1_copy_final"`. Al navegador no le sirven para renderizar nada y solo añaden peso.
2. Exceso de decimales en las coordenadas: muchas herramientas exportan con 7 decimales, por ejemplo `d="M10.1234567 15.7654321..."`. En un icono de 24 px, cualquier cifra más allá del tercer decimal no se aprecia a simple vista y solo gasta ancho de banda.
3. Capas ocultas que no se limpiaron: si durante el diseño se ocultaron guías o borradores y no se borraron antes de exportar, esos elementos `<path>` con `display="none"` siguen viajando en el archivo final.

![Sensación al limpiar rutas innecesarias de un SVG](/content/images/delete-path-meme.jpg)
*Limpiar elementos `<path>` innecesarios puede bajar un archivo de 1 MB a 2 KB.*

---

## Optimización automática con dos niveles de compresión

Editar un SVG a mano sirve para salir del paso una vez, pero en el día a día no compensa revisar archivo por archivo. Por eso en SVGDO integramos un motor de optimización que puedes probar al momento.

Puedes abrir SVGDO, arrastrar ese SVG de 5 MB y activar Split View en la parte superior izquierda para comparar el original con el resultado.

![Panel de optimización en modo Aggressive dentro de SVGDO](/content/images/svg-optimization-panel.png)
*El panel Optimize en modo Aggressive elimina el código redundante en tiempo real.*

En el panel izquierdo (Optimize) tienes dos modos según cuánto quieras apurar la compresión:

### 1. Modo seguro (Safe)

Es la opción más conservadora. Elimina declaraciones XML, espacios en blanco, comentarios y metadatos del software de diseño. También simplifica atributos `fill="none"` innecesarios y acorta los valores de color (por ejemplo, `#FFFFFF` pasa a `#fff`, o a `white` cuando resulta más corto).

Con este modo el tamaño suele bajar alrededor de un 30% sin alterar el aspecto visual del gráfico.

### 2. Modo agresivo (Aggressive)

Aquí el motor va más allá de la limpieza de metadatos y modifica la geometría para reducir bytes:

- Redondeo de coordenadas: limita los decimales de todos los puntos a una precisión razonable (normalmente entre 1 y 2 decimales).
- Fusión de trazados (Merge Paths): cuando hay varias formas conectadas con el mismo color, las combina mediante operaciones booleanas para agrupar varios `<path>` en uno solo.
- Aplanado de transformaciones: calcula y aplica los grupos `<g transform="translate(...)">` directamente sobre las coordenadas internas y elimina los nodos `<g>` envolventes que sobran.

En este modo el peso suele reducirse entre un 60% y un 80%. La contrapartida es que algunas ilustraciones muy complejas pueden mostrar una variación mínima de unos 1 px, así que conviene revisar la vista previa antes de guardar.

---

## Buenas prácticas en un proyecto frontend

Las herramientas online son útiles para revisar archivos sueltos, pero en un proyecto en marcha conviene automatizar este paso.

Lo primero es evitar subir SVG sin optimizar al repositorio de Git. Mantener archivos inflados en el historial complica las revisiones y hace crecer el repositorio sin necesidad.

En proyectos modernos (React, Vue o cualquier configuración con Webpack o Vite), lo habitual es integrar la optimización en el pipeline de build usando paquetes como `svgo`. También puedes añadir un Git hook para que, cada vez que entre un nuevo recurso en la carpeta de assets, se limpie automáticamente y un archivo de 5 MB quede en unos 20 KB antes del commit.

Por último, revisa que el servidor tenga activa la compresión Gzip o Brotli para el tipo MIME de SVG. Al ser archivos de texto con etiquetas muy repetitivas, responden muy bien a la compresión en transferencia: un icono bien optimizado puede quedarse en unas pocas decenas de bytes por red.

Si un SVG de 100 líneas puede quedar en 5 sin perder calidad, dejarlo sin optimizar es tiempo de carga regalado.

---

### Guías relacionadas

- [Ingeniería de rendimiento SVG](/resources/svg-performance-engineering)
- [Arquitectura SVG 100% frontend](/resources/pictkit-architecture)
