# Guía del editor SVGDO: edición, optimización y exportación en local

![Interfaz principal del editor SVGDO](/content/images/editor-hero.png)

SVGDO es un editor de SVG en el navegador que funciona completamente en local, sin subir tus archivos a ningún servidor.

En el día a día del desarrollo frontend suele hacer falta retocar un SVG rápido: cambiar un color, quitar un borde o limpiar un archivo inflado antes de meterlo en un componente. Muchas herramientas en línea llenan la pantalla de anuncios, exigen registro o envían archivos de diseño internos a servidores externos.

Aquí todo ocurre dentro del navegador. Cuando cierras la pestaña, los datos se descartan. Esto es lo que ofrece cada sección del editor.

---

## Biblioteca integrada con más de 3,500 íconos

En lugar de buscar íconos de código abierto en varias webs, descargarlos y pegarlos a mano, SVGDO incluye más de 3,500 íconos listos para usar dentro del propio editor.

![Panel de biblioteca de íconos en SVGDO](/content/images/editor-icon-library.png)

![Vista dividida con código XML y vista previa](/content/images/editor-split-view.png)

![Panel de optimización y compresión de SVG](/content/images/editor-optimize-panel.png)

Para insertar uno, abre la Biblioteca de Íconos en la barra lateral izquierda y busca por palabra clave (por ejemplo `apple`, `user` o `settings`). Al hacer clic en un resultado, su código fuente pasa directamente al panel de edición.

Si ya tienes tus propios archivos, puedes cargarlos de tres formas:
1. Arrastra y suelta un archivo `.svg` directamente sobre la ventana.
2. Haz clic en Subir para elegir un archivo local de tu equipo.
3. Pega una URL pública de un SVG para que el editor descargue su código por ti.

---

## Vista dividida con edición XML en tiempo real

Cuando necesitas trabajar directamente sobre el código (cambiar un `fill`, ajustar un trazo o añadir una clase CSS a un `<path>` concreto para controlarlo desde Vue o React), activa la vista dividida desde la esquina superior izquierda.

La pantalla queda repartida en dos paneles:
- A la izquierda, un editor XML con resaltado de sintaxis y sangría automática.
- A la derecha, una vista previa que se actualiza al instante.

Cualquier carácter que cambies o valor de `stroke-width` que edites se refleja en el lienzo en cuestión de milisegundos, lo que resulta mucho más cómodo que depender únicamente de un editor visual.

> Vista previa en modo oscuro: si trabajas con un SVG blanco o muy claro, se perderá sobre el fondo blanco por defecto. Usa el botón de cambio a modo oscuro en la esquina superior derecha del lienzo para comprobar cómo se ve sobre un fondo oscuro.

---

## Optimización y compresión de SVG

Los archivos exportados desde Illustrator o Figma suelen traer bastante código sobrante: bloques `<defs>` sin usar, etiquetas `<metadata>` propias del programa y capas ocultas. Todo ese peso innecesario alarga la carga de la página y ensucia el HTML.

En el panel Optimizar de la izquierda tienes dos modos:

1. Modo seguro: elimina comentarios, espacios redundantes, saltos de línea y metadatos prescindibles. No modifica la geometría ni la apariencia visual del gráfico.
2. Compresión profunda: además de limpiar ese código, simplifica curvas de Bézier, descarta elementos ocultos y borra atributos vacíos. En archivos habituales de unos 10 KB es frecuente bajarlos a cerca de 2 KB, una reducción del 80% en peso.

Al terminar, el editor muestra la diferencia de bytes antes y después para que compruebes cuánto ahorro has conseguido. Si en algún caso concreto la compresión agresiva altera un trazo complejo, el botón Restaurar original devuelve el archivo a su estado inicial.

---

## Exportación a SVG y PNG en alta resolución

Cuando terminas de ajustar el vector y necesitas entregarlo en otro formato, el panel Exportar te ahorra pasar por una herramienta externa:
- Escalado (1x / 2x / 4x): si necesitas un PNG nítido para impresión o pantallas Retina, elige 4x. El editor escala el gráfico vectorial en memoria antes de rasterizarlo para mantener los bordes definidos.
- Fondo configurable: los PNG se exportan con fondo transparente por defecto. Si vas a usarlos sobre un documento o presentación donde el fondo choca con el ícono, puedes rellenar el fondo en blanco o negro con un clic.

Desde ahí mismo puedes copiar el código SVG para pegarlo en tu proyecto, descargar el archivo SVG o exportar el PNG a la resolución que necesites.

---

### Guías relacionadas

- [Guía práctica para convertir SVG a PNG](/resources/svg-to-png-guide)
- [Guía de optimización SVG](/resources/svg-optimization)
