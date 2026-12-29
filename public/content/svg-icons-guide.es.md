# Guía de diseño de iconos SVG: flujo de trabajo de principio a fin

Al heredar proyectos antiguos, uno de los problemas más frecuentes junto al abuso de `<img>` son los iconos SVG sin ningún criterio unificado.

Abres la carpeta de recursos y te encuentras de todo: unos iconos a 24x24 y otros a 200x200; trazos de 1px mezclados con 1.5px; colores fijos como `#333` escritos en el `fill` y ocho capas de grupos `<g>` anidados sin motivo. Cuando toca añadir modo oscuro, adaptar esa colección se convierte en una tarea mucho más lenta de lo que debería.

Un SVG vive a medio camino entre el diseño y el código. Más allá de verse bien, tiene que ser predecible y fácil de mantener. Aquí no entraremos en preferencias estéticas, sino en las reglas técnicas concretas para dibujar, limpiar e integrar iconos SVG en un proyecto real.

## 1. Empieza con una cuadrícula de píxeles fija

Conviene evitar crear un marco cualquiera en Figma y ponerse a dibujar iconos sin referencia. Para mantener consistencia en una interfaz, los iconos deben partir de una cuadrícula fija. El estándar más extendido hoy es un `viewBox` de 24x24. Tanto si dibujas una aguja como un edificio, la salida debería respetar esta base:

```html
<svg viewBox="0 0 24 24" width="24" height="24">
```

### Líneas clave y relleno de seguridad

Dentro de una mesa de trabajo de 24x24 no llenes el icono hasta el borde. Deja al menos 2px de margen de seguridad por lado, de modo que el área habitual de dibujo sea de 20x20.

La razón es óptica: si colocas un rectángulo redondeado junto a un círculo con el mismo tamaño en píxeles, el círculo parece más pequeño a simple vista. Ese margen de 2px te permite ampliar el círculo ligeramente (hasta 22x22) para que ambas formas se perciban igual de grandes en pantalla.

![Vista dividida en SVGDO mostrando el viewBox y el código fuente SVG](/content/images/icon-split-view.png)

*En la vista dividida de SVGDO, lo primero que conviene comprobar es que el `viewBox` sea exactamente `0 0 24 24`. Si no lo es, toca ajustarlo antes de pasarlo al repositorio.*

## 2. Consistencia en los trazos

Si el sistema usa iconos de línea, el grosor del trazo debe ser el mismo en todo el conjunto.

En un lienzo de 24x24, un trazo de 2px es la medida habitual en sistemas de diseño como los de Apple, Google y Microsoft. Un trazo de 1px queda demasiado débil en pantallas que no son Retina, y 1.5px suele generar bordes borrosos por renderizado de subpíxeles en monitores de menor resolución.

```html
<path d="..." stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
```

También conviene usar remates redondeados (`stroke-linecap="round"`) y uniones redondeadas (`stroke-linejoin="round"`). Disimulan mejor el dentado que aparece en resoluciones bajas y dan un acabado más limpio.

Lo importante es no mezclar grosores: combinar un icono de búsqueda de 1.5px con uno de inicio de 2px rompe la coherencia visual de toda la interfaz.

## 3. Gestión de color con currentColor

Las exportaciones desde herramientas de diseño suelen llegar con valores fijos como `#000000` o cualquier otro hexadecimal.

Cuando el color queda escrito dentro del SVG, controlar estados `hover` o el modo oscuro desde CSS se vuelve incómodo y acaba empujando a soluciones poco limpias con filtros CSS.

La práctica más fiable es sustituir el color principal por `currentColor`:

```html
<!-- INCORRECTO -->
<svg fill="none" stroke="#333333">

<!-- CORRECTO -->
<svg fill="none" stroke="currentColor">
```

Con `currentColor`, el SVG se comporta como texto y hereda automáticamente la propiedad `color` de su contenedor padre. Si aplicas `color: red;` en el elemento exterior, el icono se pinta de rojo. Si en modo oscuro el texto pasa a blanco, el icono cambia con él sin añadir código ni coste extra.

## 4. Flujo de trabajo visual y de código en un solo sitio

En la práctica, es raro que todos los archivos exportados lleguen listos para producción sin retoques. Por eso ayuda tener un paso ágil para previsualizar y limpiar cada SVG antes de usarlo.

SVGDO integra esa revisión directamente en el editor, como se ve en esta grabación local (no depende de imágenes externas):

![Demostración del flujo de trabajo para importar, limpiar y exportar iconos SVG](/content/images/icon-workflow-demo.webp)

Puedes seleccionar iconos ya estandarizados de la biblioteca o arrastrar tus archivos sin procesar. Desde el panel izquierdo cambias a la vista dividida (**Split View**) para revisar el resultado visual mientras eliminas grupos `<g>` sobrantes, etiquetas `<defs>` sin uso y colores fijos. Cuando esté limpio, lo exportas en un clic.

Así evitas estar cambiando constantemente entre tu IDE y el navegador cada vez que ajustas un recurso vectorial.

## Lista de verificación antes de integrar un icono

Antes de añadir un nuevo lote de iconos SVG al proyecto, repasa estos cuatro puntos:

1. **Dimensiones uniformes:** ¿todos los iconos usan `viewBox="0 0 24 24"`?
2. **Trazo consistente:** ¿mantienen un grosor de `2px` (o el estándar definido en tu proyecto) en todo el conjunto?
3. **Herencia de color:** ¿se han sustituido los colores fijos por `currentColor`?
4. **Código limpio:** ¿se han eliminado las etiquetas redundantes y los metadatos innecesarios que exporta Figma?

Si un lote pasa esta revisión, ya evita los fallos de consistencia habituales en alrededor del 80% de los proyectos. Definir estas reglas al principio requiere poco esfuerzo y te ahorra muchos ajustes cuando la aplicación crece.
