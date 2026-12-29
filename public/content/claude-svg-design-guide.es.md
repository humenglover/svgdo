# Cómo generar y editar SVG con Claude sin pelearse con las rutas a mano

## Por qué escribir paths de SVG a mano dejó de tener sentido

Casi cualquiera que lleve un tiempo en frontend ha pasado por el mismo rato: mirar una cadena de `<path d="M10 10 C 20 20, 40 20, 50 10" />` intentando ajustar una curva sin ver el resultado en la cabeza.

A mí me pasó al principio de mi carrera con el fondo ondulado de una tarjeta. Estuve tres horas moviendo coordenadas de curvas de Bézier a mano para acabar con una forma torpe y mal proporcionada.

![Programador frustrado ajustando rutas de SVG a mano](/content/images/svg-ai-guide/meme-coding-pain.gif)

Durante años la salida fácil cuando un diseñador pasaba un gráfico vectorial complejo era rendirse y meter un `<img src="xxx.png">`, sacrificando nitidez y peso por no perder la tarde tecleando coordenadas.

Cuando llegó Figma la cosa mejoró bastante: exportabas el archivo y listo. El problema aparece cuando no quieres abrir un programa de diseño pesado para algo pequeño, o cuando necesitas gráficos de datos generados por código, configurables y dinámicos. Ahí es donde usar un modelo como Claude para redactar el SVG base te ahorra mucho trabajo mecánico.

## Qué aporta Claude al trabajar con gráficos vectoriales

La ventaja de pedirle un gráfico a Claude no es obtener un mapa de bits llamativo como el de un generador de imágenes, sino código `<svg>` estándar que puedes pegar directo en el HTML, editar en cualquier momento y mantener en unos pocos kilobytes.

La primera prueba que hice fue tan simple como pedirle en el chat: "Usa SVG para dibujar un gráfico circular minimalista, con aspecto técnico, tres colores y algunos degradados".

En unos tres segundos tenía un bloque SVG bastante limpio y listo para revisar.

![Reacción al ver el primer SVG generado por IA](/content/images/svg-ai-guide/meme-mind-blown.gif)

A partir de ahí el flujo cambia por completo: en lugar de empezar con un lienzo en blanco, partes de un borrador funcional y dedicas el tiempo a pulir lo que realmente importa.

## Paso 1: Abre un editor con vista previa en tiempo real

Antes de empezar a pedir código, necesitas un sitio cómodo donde probarlo y corregirlo. Guardarlo como archivo `.svg` local y arrastrarlo al navegador cada vez que cambias un número se vuelve lento enseguida.

En SVGDO puedes pegar el código que devuelve Claude en el panel izquierdo y ver el resultado al instante a la derecha:

![Interfaz de edición y vista previa de SVGDO](/content/images/svg-ai-guide/platform-usage-1.png)

Si un color no encaja o un elemento queda desplazado, lo corriges ahí mismo. También puedes formatear el código y añadir filtros sin cambiar de herramienta, así que conviene tener SVGDO abierto mientras lees el resto del flujo.

## Paso 2: Usa una plantilla de prompt clara

Pedir solo "dibújame una imagen" rara vez da un buen resultado. Claude responde mucho mejor cuando le pasas requisitos concretos, igual que en un ticket de desarrollo. Esta plantilla suele funcionar bien como base:

> "Eres un ingeniero frontend y diseñador UI senior. Por favor, usa SVG puro para dibujar [describe lo que necesitas].
>
> Requisitos específicos:
> 1. Dimensiones: [ej., `viewBox="0 0 800 600"`]
> 2. Estilo: [ej., minimalista, plano, glassmorphism, cyberpunk]
> 3. Paleta de colores: [especifica colores, ej., usa #1e293b para el fondo, el color principal es #3b82f6]
> 4. Detalles: [elementos específicos a incluir, como sombras, bordes redondeados, texto específico]
>
> Devuelve únicamente código SVG bien formateado y listo para renderizar. Sin explicaciones adicionales."

### Ejemplo práctico: un dashboard de datos moderno

Si aplicas la plantilla para pedir un marcador de posición de un dashboard de datos, el prompt queda así:

```text
Eres un ingeniero frontend y diseñador UI senior. Por favor, usa SVG puro para dibujar un marcador de posición de dashboard de datos moderno.

Requisitos específicos:
1. Dimensiones: viewBox="0 0 1000 600"
2. Estilo: Glassmorphism, fondo con un degradado oscuro.
3. Paleta de colores: Fondo azul profundo, tarjetas de panel en blanco semitransparente, datos destacados en verde neón y morado neón.
4. Detalles: Incluye un gráfico de líneas curvas, un gráfico de medio anillo y algunos textos de relleno.

Por favor, saca SOLAMENTE código SVG bien formateado. Sin explicaciones adicionales.
```

Si pegas el SVG resultante en SVGDO, verás que la estructura inicial sale muy bien resuelta y que el ahorro de tiempo se nota desde el primer intento.

![Escribiendo prompts rápido para generar código SVG](/content/images/svg-ai-guide/meme-hacker-typing.gif)

En lugar de pelear con cada trazado, describes el layout y pasas directamente a revisarlo.

## Paso 3: Ajusta los detalles en SVGDO

Claude escribe buen código vectorial, pero no ve el resultado renderizado. Por eso a veces apila capas en mal orden, desalinea etiquetas o deja texto ligeramente fuera del lienzo.

Ahí es donde entra la segunda pasada en SVGDO:

![Ajustes manuales y vista previa en tiempo real en SVGDO](/content/images/svg-ai-guide/platform-usage-2.png)

Con el render en directo delante resulta sencillo:

1. Ajustar coordenadas: corregir los valores de `cx` y `cy` que hayan quedado movidos.
2. Cambiar colores: sustituir la paleta que eligió el modelo por los tonos reales de tu marca.
3. Añadir interactividad: incorporar etiquetas `<animate>` dentro del propio SVG o exportarlo para controlarlo con CSS y JavaScript externos.

Funciona muy bien como un flujo combinado: Claude levanta el esqueleto y tú afinas los detalles visuales viendo el resultado real.

## Dónde falla la IA: evita la geometría orgánica compleja

Aunque este método sea muy práctico, tiene límites claros. Cuando le pides a Claude ilustraciones vectoriales muy complejas e irregulares, como el retrato realista de una persona, el resultado se desmorona: genera miles de líneas de `<path>`, el navegador se vuelve lento al renderizarlo y la imagen acaba siendo irreconocible.

Tres reglas prácticas para no perder tiempo:

1. No le pidas rostros humanos realistas ni ilustraciones orgánicas muy detalladas.
2. Úsalo para geometría limpia, gráficos, componentes de UI, logotipos sencillos e iconos, que es donde rinde mejor.
3. Si el gráfico es grande, divídelo en partes. En lugar de pedir toda la escena de golpe, genera primero la base y luego añade los elementos secundarios.

## Cómo sacarle partido en el día a día

Combinar Claude para generar la estructura inicial con SVGDO para previsualizar y ajustar en tiempo real elimina la parte más pesada de trabajar con SVG a mano. Para marcadores de posición de interfaz, dashboards de datos y fondos decorativos suele bastar con un buen prompt y unos minutos de retoque manual, así que puedes reservar tu tiempo para los problemas de producto que sí lo requieren.
