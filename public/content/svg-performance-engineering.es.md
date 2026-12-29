# Rendimiento en SVG: cómo editar archivos vectoriales de 100,000 nodos en el navegador

Hace poco probamos un archivo SVG aparentemente inofensivo en nuestro editor: 750 kilobytes, un documento XML normal que podrías adjuntar en un correo sin pensarlo. Cuando el parser terminó de leerlo, las cifras dejaron claro el problema: 3,143 elementos `<path>`, 9,431 atributos `d` y 9,436 líneas de marcado. Contenía cada condado de Estados Unidos como su propio polígono, y cada polígono estaba por convertirse en un nodo DOM independiente.

El archivo se renderizó sin errores. El problema empezó cuando el usuario arrastró el mapa por el lienzo. No llegó a congelarse por completo, pero la tasa de cuadros cayó al punto de poder contar los fotogramas con la vista: el cursor se movía y el mapa lo alcanzaba tres segundos después.

A primera vista cuesta creerlo: un archivo de 750 KB pesa menos que cualquier GIF corto. ¿Por qué le cuesta tanto trabajo al navegador?

![Reacción ante el tamaño real del DOM en un SVG de 750 KB](https://i.giphy.com/26gseQZ5oUvc2mkFi.gif)
*Cuando un archivo de texto de 750 KB termina generando suficientes nodos DOM como para saturar el renderizado del navegador.*

Después de hacer bastante profiling, la causa es evidente: SVG no es un formato de imagen en el navegador, es un formato de DOM. Cada forma es un elemento vivo con costos de estilo, layout y pintado. Cuando un documento vectorial supera cierto umbral, el rendimiento cae de golpe. En este artículo repasamos por qué un SVG de 750 KB puede saturar una pestaña y qué técnicas concretas (culling por viewport, nivel de detalle, diffing sobre AST y un pipeline de actualización agrupado) permiten a SVGDO editar archivos de 100,000 nodos con fluidez.

## El costo real de cada nodo SVG en el DOM

Conviene empezar por cómo trata el navegador a un archivo SVG.

Un elemento SVG no es simplemente una forma dibujada en pantalla. MDN lo explica con claridad: SVG fue diseñado específicamente para integrarse con otros estándares web, incluidos CSS, el DOM y JavaScript ([documentación de MDN](https://developer.mozilla.org/en-US/docs/Web/SVG)). Un `<path>` es un `SVGPathElement`. Tiene estilos calculados, clases, listeners de eventos y un lugar en el árbol de renderizado. Participa en el recálculo de estilos, el layout y el pintado igual que un `<div>`, solo que suele ser más costoso porque su geometría está formada por curvas arbitrarias y no por rectángulos.

Cuando se dice que SVG es ligero, normalmente se habla de un icono o una ilustración pequeña. El formato escala bien; el DOM no. Así se ve la escala con referencias reales:

![Escala del costo de nodos SVG en el DOM](/content/images/articles/svg-dom-cost.svg)
*Escala de nodos: 1 nodo para un icono, ~800 para una página típica (umbral de advertencia de Lighthouse), 3,143 para un mapa real de condados, más de 10,000 donde Lighthouse marca fallo y 100,000 en archivos industriales. Cada nivel multiplica el costo de estilo, layout y pintado.*

Vale la pena citar los umbrales exactos. La auditoría de tamaño excesivo del DOM de Google Lighthouse ([documentación de Lighthouse](https://developer.chrome.com/docs/lighthouse/performance/dom-size/)) muestra una advertencia cuando el body de la página supera los ~800 nodos y un error por encima de ~1,400. Esas cifras aplican a páginas web completas, no a un único SVG. La propia auditoría resume tres motivos por los que un DOM grande degrada el rendimiento: bytes de red gastados en nodos invisibles, recálculo constante de posiciones y estilos durante la interacción y presión de memoria por scripts que mantienen referencias a esos nodos.

El mapa de condados tiene 3,143 nodos: ya está 2.2× por encima del umbral de error de Lighthouse, y es apenas una capa de un documento editable. Si sumas una segunda capa, etiquetas de texto, una marca de agua y los controladores de selección, el árbol DOM de la sesión de edición alcanza el tamaño de un sitio entero, con la diferencia de que cada nodo es una ruta bézier que debe recalcularse en cada interacción. El navegador no es lento por defecto; le estás pidiendo que mantenga miles de nodos activos y los actualice en cada fotograma.

A esto se suma un detalle poco obvio: la especificación SVG no impone ningún límite de longitud al atributo `d`. La referencia de MDN documenta su sintaxis, pero no fija un máximo de comandos ni de líneas, y ningún navegador declara un tope oficial a partir del cual deje de procesarlo. El límite real lo marca el tiempo de CPU del motor de renderizado. Un archivo completamente válido puede tener cientos de miles de comandos en una sola ruta y hacer que la fase de pintado pase de 16 ms a 1.6 segundos, sin errores ni advertencias en consola. Un editor tiene que manejar esos documentos antes de volcarlos al DOM.

## Por qué cambiar un solo elemento cuesta tanto

El problema que suele afectar a los editores SVG sencillos es que el costo de una edición no depende del tamaño del cambio, sino del tamaño del árbol.

Cuando el usuario arrastra un nodo, cambia el color de un trazo o mueve un punto de una ruta, el navegador tiene que volver a pasar por tres fases:

1. **Recálculo de estilo**: recorre el árbol, evalúa selectores y actualiza los estilos calculados. El costo crece según la cantidad de nodos por la complejidad de los selectores.
2. **Layout**: recalcula la geometría. En SVG, los cambios geométricos pueden propagarse hacia los descendientes y, en ciertos casos, hacia los ancestros, de modo que modificar un contenedor raíz obliga a recalcular todo lo que cuelga de él.
3. **Pintado (Paint)**: rasteriza las formas. En un `<path>`, esto implica aplanar curvas bézier, aplicar anti-aliasing en los bordes y rellenar la región. Una sola cadena `d` con diez mil comandos ya tiene un costo de pintado alto.

Si haces esto en cada fotograma durante un arrastre, el impacto se acumula rápido. La estrategia habitual de actualizar el DOM en cada evento ejecuta todo el pipeline por cada `pointermove`. Con 3,000 nodos ya se nota el retraso; con 30,000 se vuelve inutilizable; con 100,000 la pestaña deja de responder de forma práctica.

Lo irónico es que la mayoría de las ediciones ni siquiera modifican la estructura del árbol. Cuando arrastras una forma de (10,10) a (12,14), solo cambian las coordenadas de un elemento. Los otros 99,999 nodos siguen iguales. Sin embargo, el enfoque directo obliga al navegador a reprocesar el conjunto completo.

Pensemos en un ejemplo concreto: el usuario arrastra un punto de anclaje de una ruta. Si cada `pointermove` llama directamente a `setAttribute('d', newValue)`, el navegador vuelve a parsear, recalcular y pintar en cada evento. Un arrastre con 120 eventos provoca 120 pasadas completas del pipeline. De esos 120 valores, solo importa el último de cada fotograma; los otros 119 estados intermedios ni siquiera llegan a verse en pantalla. Agrupar esas actualizaciones y aplicarlas una vez por fotograma hace el mismo trabajo visual con una fracción del costo.

## Primero el AST: editar el modelo, no el DOM

La decisión arquitectónica más importante es que el DOM nunca debe ser la fuente de verdad del editor.

En SVGDO, el archivo se parsea a un AST (un árbol de objetos en memoria que representa cada elemento, atributo y comando de ruta) y todas las ediciones se aplican sobre ese modelo. El DOM funciona únicamente como una vista. Cuando el usuario cambia el color de un trazo, mutamos un nodo del AST, no un elemento del DOM. (Es el mismo enfoque de procesamiento en cliente que explicamos en [la arquitectura de Pictkit](/resources/pictkit-architecture): parsear una vez, editar en memoria y renderizar de forma controlada.)

Para el rendimiento, la ventaja es clara: comparar dos árboles en memoria y detectar que cambiaron tres nodos toma microsegundos, sin recálculo de estilos, layout ni pintado. El DOM ni siquiera interviene durante la lógica de edición. El trabajo real ocurre solo al aplicar ese diff, y en ese momento ya sabemos exactamente qué nodos hay que tocar.

En un archivo de 100,000 nodos donde el usuario modifica una sola ruta, el diff del AST genera un parche de 1 elemento.

## Culling por viewport: no renderices lo que no está en pantalla

El AST reduce el costo de las actualizaciones, pero queda el costo inicial y el de estado estable. Si el usuario mira un viewport de 1200×800 dentro de un documento de 50,000×30,000 unidades, la mayor parte del SVG está fuera de la pantalla. Esos elementos no son visibles, pero siguen consumiendo presupuesto de estilo, layout y pintado si permanecen activos en el DOM.

La solución es una técnica clásica de gráficos: culling por viewport, es decir, renderizar únicamente lo que cae dentro del área visible.

![Diagrama de culling por viewport y nivel de detalle](/content/images/articles/svg-viewport-culling.svg)
*Un documento de 100,000 nodos, un viewport que muestra alrededor de 2,000 y un índice quadtree que los localiza en O(log n). Los otros 98,000 nodos quedan fuera del trabajo del renderizador.*

La implementación suele apoyarse en tres capas:

- **`content-visibility: auto`**: una propiedad CSS que indica al navegador que omita el estilo, layout y pintado de los subárboles fuera del viewport. En las pruebas publicadas por web.dev sobre content-visibility ([artículo de web.dev](https://web.dev/articles/content-visibility)), el tiempo de renderizado bajó de 232 ms a 30 ms (cerca de 7× más rápido) en una página con numerosas secciones fuera de pantalla. Es la opción nativa más sencilla para cualquier interfaz cargada de SVG.
- **Indexación espacial**: cuando necesitas control más preciso (qué elementos están bajo el cursor o qué formas cruzan el área visible), un quadtree es la estructura estándar. El módulo d3-quadtree ([documentación de d3-quadtree](https://d3js.org/d3-quadtree)) ofrece el método `visit` para recorrer únicamente los nodos que intersecan un rectángulo dado. Buscar los nodos visibles entre 100,000 elementos pasa de O(n) a algo cercano a O(log n).
- **Renderizado del subconjunto visible**: el renderizador recorre el documento una vez, consulta el índice espacial para obtener los nodos que cruzan el viewport y construye el DOM solo con ese grupo. Cuando el usuario desplaza el lienzo, se vuelve a consultar el índice y se actualizan los subárboles necesarios.

Si el viewport muestra el 2% del documento, el culling reduce el costo de estado estable del navegador al 2% antes de aplicar cualquier otra optimización.

## LOD: ajustar el detalle según el nivel de zoom

El culling resuelve el problema espacial, mientras que el LOD (level of detail, o nivel de detalle) resuelve el problema de la densidad. Un polígono de condado que ocupa toda la pantalla al 500% de zoom se reduce a un par de píxeles al 5% de zoom; no tiene sentido mantener toda su geometría en ese estado.

En un editor SVG, la escala suele dividirse en tres niveles:

- **Zoom alejado**: se renderiza geometría simplificada, colapsando elementos diminutos, fusionando subrutas y reduciendo puntos por ruta.
- **Zoom medio**: nivel intermedio que conserva la estructura general y descarta el ruido visual.
- **Zoom cercano**: fidelidad completa, cargando las rutas originales sin simplificar únicamente para la zona visible.

Es la misma idea de pirámide de detalle que usan Google Maps y los motores de videojuegos, y encaja bien con SVG porque la simplificación de polilíneas es un problema bien resuelto. El algoritmo clásico es Douglas-Peucker (o Ramer-Douglas-Peucker, RDP), un método O(n log n) que descarta puntos cuya desviación respecto a la curva simplificada cae por debajo de una tolerancia. No es una API nativa del navegador sino un algoritmo de geometría computacional, muy práctico cuando necesitas pasar una ruta de 50,000 puntos a 5,000 sin pérdida visual apreciable a bajo zoom.

Para manipular rutas en el día a día, `svgpath` ([github.com/fontello/svgpath](https://github.com/fontello/svgpath)) es nuestra herramienta principal. Parsea la cadena del atributo `d` (no el XML completo) y ofrece una API encadenable para operaciones frecuentes en un editor: `round(precision)` para cuantizar coordenadas y acortar la cadena, `abs()/rel()` para alternar entre comandos absolutos y relativos (los relativos suelen comprimir mejor) y `unarc()` para convertir arcos en curvas bézier cuando conviene trabajar con una representación uniforme. Combinado con `svgo` ([github.com/svg/svgo](https://github.com/svg/svgo), más de 22k estrellas) para limpiar metadatos de editores, comentarios y atributos redundantes, una pasada previa de optimización reduce tanto el peso del archivo como la complejidad de nodos antes de tocar el DOM.

Con LOD, al 10% de zoom el renderizador dibuja rutas simplificadas con una fracción de los nodos originales. Al 100% de zoom entrega la geometría completa, pero solo para el grupo de rutas que entran en el viewport.

## El pipeline de actualización: diff, patch, batch y composite

Con el AST, el culling y el LOD en su sitio, el último paso es controlar cómo llegan los cambios a la pantalla. Incluso un parche de tres nodos puede generar tirones si se aplica mal.

El flujo tiene cinco etapas:

1. **AST**: la edición muta el modelo en memoria.
2. **DIFF**: compara el AST anterior y el nuevo para generar un conjunto mínimo de cambios (por ejemplo, tres atributos en un único elemento).
3. **PATCH**: aplica esos cambios con llamadas puntuales a `setAttribute`. Sin reconstruir con `innerHTML`, sin volver a parsear y sin reemplazar todo el SVG.
4. **BATCH (rAF)**: agrupa todo lo ocurrido desde el último fotograma en una sola actualización programada con `requestAnimationFrame`. Si un arrastre dispara 60 eventos por segundo, el DOM se actualiza una vez por fotograma y no en cada evento suelto.
5. **COMPOSITE (GPU)**: resuelve el paneo y el zoom mediante `transform` de CSS, que el navegador compone en la GPU sin recalcular layout ni pintado.

![Diagrama del pipeline de actualización AST a GPU](/content/images/articles/svg-update-pipeline.svg)
*AST -> DIFF -> PATCH -> rAF -> GPU. El enfoque directo vuelve a renderizar el árbol completo en cada evento; el pipeline actualiza solo los nodos afectados, una vez por fotograma, apoyándose en el compositor.*

Estas recomendaciones coinciden con las guías oficiales de rendimiento del navegador, como el tutorial de optimización de Canvas en MDN ([guía de MDN](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API/Tutorial/Optimizing_canvas)): renderizar únicamente las diferencias en pantalla, usar `requestAnimationFrame` en lugar de temporizadores fijos y aprovechar los transforms de CSS porque corren en la GPU. Aunque la guía está escrita pensando en `<canvas>`, aplica igual porque se refiere al pipeline de renderizado que comparten ambos formatos.

Un detalle práctico sobre throttling frente a batching: aplicar debounce con `setTimeout(…, 200)` introduce latencia visible y además dispara actualizaciones fuera de sincronía con el refresco de pantalla. Agrupar con rAF ejecuta el trabajo exactamente una vez por fotograma, alineado con el monitor, sin retraso artificial.

## SVG frente a Canvas: cuándo cambiar de herramienta

También conviene dejar claros los límites de este enfoque.

Si necesitas mover decenas de miles de nodos en cada fotograma (un sistema de partículas, un grafo dirigido por fuerzas con 50,000 nodos en vivo o una visualización en tiempo real), SVG no es la herramienta adecuada. Canvas existe precisamente para esos escenarios: MDN lo plantea para animaciones, gráficos de juegos, visualización de datos, manipulación de fotos y video en tiempo real ([documentación de Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API)). Funciona como un bitmap de modo inmediato: dibujas, muestras y olvidas. No hay nodos DOM, ni recálculo de estilos, ni layout por elemento. En esas cargas, Canvas o WebGL superan ampliamente a SVG, y `OffscreenCanvas` permite incluso sacar el renderizado del hilo principal.

Lo que se pierde al pasar a Canvas es justamente lo que hace editable a SVG: no hay árbol DOM, no hay accesibilidad nativa (MDN advierte que el contenido en canvas no se expone a las herramientas de accesibilidad como el HTML semántico), no hay estilos CSS por elemento y no hay nitidez infinita al hacer zoom. No puedes inspeccionar una forma individual en DevTools, ni adjuntar un clic a un polígono concreto, ni editar una ruta aislada. Solo hay píxeles en un buffer.

Para un editor, la división práctica suele ser esta: SVG para la capa editable, interactiva y semántica; Canvas (o una vista previa rasterizada) únicamente cuando el cuello de botella sea el volumen bruto de píxeles en movimiento. Un editor casi siempre modifica pocos elementos a la vez, que es exactamente el tipo de carga que SVG maneja bien cuando aplicas culling, simplificación y diffing. Un archivo estático de 100,000 nodos es manejable en SVG; un sistema de partículas de 100,000 nodos en movimiento continuo no lo es.

Incluso Canvas tiene límites duros de resolución: MDN señala que, aunque la mayoría de los navegadores de escritorio admiten lienzos por encima de 10,000×10,000 píxeles, en dispositivos iOS el límite es 4096×4096 ([referencia del elemento canvas](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/canvas)), y más allá de ese tamaño las operaciones de dibujo fallan en silencio. En un editor, mantener viva la capa vectorial sigue siendo una ventaja concreta.

## Caso práctico: el mapa de condados de EE. UU.

Volviendo al archivo inicial: es un SVG real de 750 KB procedente de Wikimedia Commons donde cada condado de Estados Unidos es su propio `<path>` ([archivo en Wikimedia Commons](https://commons.wikimedia.org/wiki/File:USA_Counties_with_FIPS_and_names.svg)).

![Mapa SVG de condados de Estados Unidos con 3,143 rutas](/content/images/articles/svg-counties-sample.svg)
*3,143 rutas, 9,431 atributos `d`, 9,436 líneas y 750 KB. Un archivo vectorial habitual que supera en 2.2× el umbral de error de DOM de Lighthouse.*

Así se comporta al aplicar las estrategias anteriores:

1. **Parseo único** hacia un AST: alrededor de 15 ms para 750 KB en un portátil de gama media. El parseo XML es rápido y no era el cuello de botella.
2. **Culling por viewport**: el mapa mide 555×352 unidades y el viewport del editor muestra solo una parte. El renderizador materializa en el DOM únicamente los condados visibles (unos pocos cientos de rutas como máximo) junto con una versión simplificada del resto a bajo zoom.
3. **LOD según el zoom**: al alejar la vista, el mapa se dibuja con rutas simplificadas mediante RDP hasta quedar en unos pocos cientos de puntos totales. Al acercar hacia una zona concreta como Kansas, se carga la geometría completa solo para los condados visibles.
4. **Edición con diff de AST**: si el usuario renombra el título de un condado, cambia un nodo del AST, se ejecuta un único `setAttribute` en el DOM dentro de un batch de rAF. El costo se mantiene en microsegundos.
5. **Paneo y zoom con `transform` de CSS**: la composición pasa a la GPU sin recalcular layout.

El mismo arrastre que antes dejaba la pestaña entre saltos ahora se mantiene a 60 fps estables, porque el DOM en estado estable ronda los ~200 nodos en lugar de 3,143 y el costo de actualización por fotograma es prácticamente cero mientras el gesto sea solo una transformación.

Ninguna de estas mejoras depende de APIs exóticas; basta con evitar que el navegador tenga que procesar todo el documento a la vez.

## Qué revisar en tu propio editor SVG

El caso del mapa de condados deja una conclusión directa: un archivo de 750 KB con 3,143 rutas no es un reto para el parser. Se vuelve lento únicamente cuando se vuelca íntegro en el DOM y se obliga al navegador a gestionar miles de elementos vivos en cada interacción.

Las cuatro reglas básicas que conviene mantener claras:

- **Edita el modelo, no el DOM**: mantén un AST en memoria, calcula diffs y aplica parches puntuales.
- **No renderices lo que no se ve**: aplica culling por viewport con `content-visibility` y un índice espacial.
- **Ajusta el detalle al zoom**: usa LOD y simplificación de rutas (RDP, `svgpath`, `svgo`) para reducir densidad cuando se aleja la vista.
- **Agrupa y compone**: usa rAF para agrupar cambios y `transform` de CSS en la GPU en lugar de re-renderizar en cada evento.

Los archivos vectoriales siguen creciendo en peso y complejidad: planos arquitectónicos, mapas urbanos, diseños de circuitos, vistas previas para impresión 3D y exportaciones de CAD. El navegador puede editar documentos de 100,000 nodos siempre que no se le obligue a renderizarlo todo al mismo tiempo.

Si estás construyendo un editor vectorial, puedes usar los diagramas de este artículo como lista de verificación: define primero dónde vive el AST, comprueba si los nodos fuera de pantalla siguen en el DOM y mide cuántos re-renderizados completos dispara un solo arrastre. Con esos tres puntos resueltos, manejar exportaciones grandes de CAD, GIS o diseño industrial deja de ser un problema de suerte y pasa a ser un problema de ingeniería predecible.

![Pantalla de error del sistema](https://i.giphy.com/XUqcmSSeTUbupSeGA4.gif)
*El resultado habitual cuando se intenta volcar un árbol vectorial completo al DOM de una sola vez.*

*Este artículo forma parte de la serie de ingeniería de SVGDO. Entrega anterior: [Arquitectura de Pictkit: procesamiento vectorial en el cliente](/resources/pictkit-architecture).*
