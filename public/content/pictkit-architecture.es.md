# Procesar SVG en el navegador: análisis AST y renderizado local en SVGDO

Hace unos meses vi a un compañero editar iconos SVG subiendo cada archivo a una herramienta online solo para cambiar un color de trazo. Esperaba a que el servidor lo procesara, ajustaba un `stroke="#ff0000"` y volvía a descargarlo. Esa fricción tan innecesaria fue lo que me llevó a empezar SVGDO.

No nació como un manifiesto sobre privacidad. Simplemente parecía absurdo dar un rodeo por la red para hacer un cambio trivial. Al ir construyendo el motor de análisis, quedó claro que el problema técnico iba bastante más allá de la comodidad.

---

## Por qué enviar un SVG a un servidor tiene poco sentido

En desarrollo web nos hemos acostumbrado a mover datos que ya viven en la RAM del navegador: se serializan a texto, se envuelven en cabeceras HTTP, cruzan media docena de capas de red hasta un servidor a cientos o miles de kilómetros, se modifica un atributo XML y la respuesta recorre el camino inverso.

Si descompones lo que ocurre en un editor SVG online convencional, la cadena se ve así:

Paso 1: serialización y empaquetado. El navegador coge el contenido SVG (que ya es una cadena de texto en memoria) y lo mete en un `multipart/form-data`. Construir el boundary, codificar el cuerpo y calcular el `Content-Length` tiene un coste. En un SVG de 4KB, esa sobrecarga puede sumar entre 2 y 3KB al payload.

Paso 2: viaje por la red. El paquete sale de tu equipo, pasa por el router local y el módem de tu ISP, recorre varios saltos de backbone y llega al centro de datos. Incluso con buena fibra hablamos de 20 a 80ms de latencia. Si el servidor está en otra región o continente, añade otros 100 a 300ms.

Paso 3: cadena de infraestructura. La petición entra en un balanceador de carga (NGINX, HAProxy o el ALB de AWS), pasa a un servidor de aplicaciones y, si hay cola, espera. Luego toca leer el stream HTTP, parsear el `multipart/form-data`, extraer el fichero y, por fin, tocar el SVG. Al terminar, se vuelve a serializar la respuesta.

Paso 4: superficie de ataque innecesaria. Un parser XML mal configurado abre la puerta a ataques XXE (XML External Entity). Todavía se ven servicios con `resolveEntities: true` habilitado, lo que permite incrustar una carga como esta:

```xml
<!DOCTYPE foo [
  <!ENTITY xxe SYSTEM "file:///etc/passwd">
]>
<svg>&xxe;</svg>
```

Si el parser del servidor resuelve esa entidad, el contenido de `/etc/passwd` acaba filtrado en la respuesta. No es algo hipotético: entre 2018 y 2023 se registraron más de 200 CVEs vinculados al procesamiento inseguro de XML en servicios de manipulación de imágenes. Cada web a la que subes un SVG amplía tu exposición.

Incluso dejando aparte la seguridad, estás desaprovechando hardware que ya tienes delante. Un navegador actual compila JavaScript a código máquina con motores como V8, expone la GPU para renderizar gráficos, permite paralelizar con Web Workers, guarda estado en IndexedDB y lee archivos locales con FileReader. Mandar una cadena XML a un servidor externo para que ejecute `element.setAttribute('fill', '#ff0000')` es como tener un coche en el garaje y pedir un taxi para ir a la esquina.

![Reacción ante arquitecturas sobredimensionadas](/content/images/this-is-fine-css.gif)
*Desplegar un clúster de Kubernetes de 3 nodos con balanceador, Redis y cola de mensajes para cambiar el color de un icono suele ser síntoma de arquitectura sobredimensionada.*

---

## La arquitectura sin servidor de SVGDO

SVGDO parte de una regla directa: si el dato ya está en el navegador, todo el procesamiento ocurre en el navegador, sin excepciones.

Esta arquitectura de cero servidor se apoya en tres decisiones de diseño.

### Aislamiento local y privacidad por diseño

Al ejecutar el 100% de la lógica dentro de la sandbox del navegador, la privacidad deja de depender de lo que prometa un documento de términos y condiciones. Tus iconos corporativos, diseños sin publicar o prototipos nunca salen de la RAM de tu equipo. Si abres las DevTools en la pestaña Network, no verás peticiones salientes con tus archivos; si cortas la conexión a internet, SVGDO sigue funcionando igual.

El código directamente carece de endpoints de subida para procesar tus SVG, así que los datos no pueden filtrarse desde el servidor porque el servidor no los recibe.

### Renderizado con GPU en lugar de viajes de red

Cuando cambias un atributo de estilo en un nodo SVG del DOM, el motor del navegador (Skia en Chrome, WebRender en Firefox, Core Animation en Safari) recalcula únicamente los píxeles afectados y los envía a la VRAM mediante la GPU. Todo pasa por debajo de los 16ms, el presupuesto por frame necesario para sostener 60FPS.

En un flujo cliente-servidor, en cambio, hay que enviar la petición, esperar la respuesta, recibir el bitmap, decodificarlo y pintarlo en un `<canvas>` o sustituir el DOM. Para cuando llega el resultado, se ha perdido la sensación de respuesta inmediata.

### Coste marginal cero al escalar

Cada operación ejecutada en un backend consume CPU, memoria, ancho de banda y almacenamiento. Alguien paga esa factura, y tarde o temprano se traslada al usuario en forma de suscripciones, cuotas estrictas o monetización de datos.

En SVGDO, el usuario aporta su propia CPU para parsear, su propia GPU para renderizar y su propio disco para guardar. Nosotros servimos el código estático una vez. Desde el punto de vista de infraestructura, el coste marginal por operación adicional es cero.

![Previsualización del renderizado local en SVGDO](/content/images/articles/pictkit-local-rendering-preview.png)
*Panel de previsualización de SVGDO: el renderizado del SVG, el resaltado de nodos y la cuadrícula de transformación se calculan en la GPU local, con la pestaña Network vacía.*

---

## Cómo funciona el motor por dentro

Pasemos a la implementación concreta de cada pieza del editor.

### 3.1 Parsing: de XML a AST en menos de un milisegundo

La entrada de SVGDO se apoya en la API `FileReader`. Cuando sueltas un archivo SVG sobre la ventana, interceptamos el evento `drop` y leemos sus bytes en un `ArrayBuffer`:

```javascript
const file = event.dataTransfer.files[0];
const reader = new FileReader();

reader.onload = (e) => {
  const rawBytes = new Uint8Array(e.target.result); // Ya en RAM
  const decoder = new TextDecoder('utf-8');
  const xmlString = decoder.decode(rawBytes);
  
  // Aquí empieza la magia: parsing síncrono en el hilo principal
  const ast = parseSVGToAST(xmlString);
  
  // Solo entonces actualizamos el DOM
  renderASTToDOM(ast);
};

reader.readAsArrayBuffer(file);
```

Usar `readAsArrayBuffer` en lugar de `readAsText` da control explícito sobre la decodificación. Algunos SVG incluyen declaraciones como `<?xml version="1.0" encoding="ISO-8859-1"?>` que `readAsText` puede interpretar de forma incorrecta; al leer bytes en crudo, decidimos nosotros cómo decodificarlos.

La función `parseSVGToAST` implementa un parser descendente recursivo que recorre el XML carácter a carácter y construye un árbol de sintaxis abstracta. Evita las expresiones regulares para la estructura (que suelen derivar en backtracking catastrófico) y trabaja con una máquina de estados finitos.

Esta es una versión simplificada del lexer:

```javascript
function tokenize(xml) {
  const tokens = [];
  let pos = 0;
  
  while (pos < xml.length) {
    // Consumir espacios en blanco
    if (/\s/.test(xml[pos])) {
      pos++;
      continue;
    }
    
    // Detectar apertura de etiqueta
    if (xml[pos] === '<') {
      pos++;
      
      // ¿Es un comentario? <!-- ... -->
      if (xml.slice(pos, pos + 3) === '!--') {
        const end = xml.indexOf('-->', pos);
        tokens.push({ type: 'COMMENT', value: xml.slice(pos + 3, end) });
        pos = end + 3;
        continue;
      }
      
      // ¿Es una etiqueta de cierre? </g>
      if (xml[pos] === '/') {
        pos++;
        const nameEnd = xml.indexOf('>', pos);
        tokens.push({ type: 'CLOSE_TAG', name: xml.slice(pos, nameEnd) });
        pos = nameEnd + 1;
        continue;
      }
      
      // Etiqueta de apertura: <path d="..." fill="..." />
      const nameEnd = xml.indexOf('>', pos);
      const fullTag = xml.slice(pos, nameEnd);
      const spaceIdx = fullTag.indexOf(' ');
      const name = spaceIdx === -1 ? fullTag : fullTag.slice(0, spaceIdx);
      
      const selfClosing = xml[nameEnd - 1] === '/';
      const attrs = parseAttributes(fullTag.slice(name.length));
      
      tokens.push({
        type: selfClosing ? 'SELF_CLOSING_TAG' : 'OPEN_TAG',
        name,
        attributes: attrs
      });
      
      pos = nameEnd + 1;
      continue;
    }
    
    // Contenido de texto entre etiquetas
    const tagStart = xml.indexOf('<', pos);
    const text = xml.slice(pos, tagStart === -1 ? xml.length : tagStart);
    if (text.trim()) {
      tokens.push({ type: 'TEXT', value: text });
    }
    pos = tagStart === -1 ? xml.length : tagStart;
  }
  
  return tokens;
}
```

En un portátil moderno, este lexer tokeniza un SVG habitual de 5KB en menos de 0.3ms, medido de forma repetida con `performance.now()`.

Con los tokens listos, el parser arma el AST. Cada nodo representa un elemento SVG con atributos tipados, nodos hijos y la ubicación exacta dentro del archivo original para poder señalar errores con precisión:

```javascript
// Estructura simplificada de un nodo AST
{
  type: 'element',
  tagName: 'path',
  attributes: {
    d: { type: 'path_data', value: 'M 10 10 L 20 20 ...' },
    fill: { type: 'color', value: '#ff0000' },
    stroke: { type: 'color', value: '#000000' },
    'stroke-width': { type: 'number', value: 2, unit: 'px' }
  },
  children: [],
  sourceLocation: { line: 247, column: 4, length: 156 },
  computedBBox: null  // Se calcula bajo demanda
}
```

Por qué construir un AST propio en vez de delegar en `DOMParser`:

1. Control de errores: `DOMParser` tolera XML malformado e intenta repararlo en silencio, a veces con efectos inesperados. Un parser propio indica exactamente la línea y la columna del fallo.
2. Preservación del formato: `DOMParser` normaliza el documento, reordena atributos, recorta espacios y expande entidades. Si el objetivo es editar un SVG respetando su formato original, ese comportamiento estorba. El AST conserva el contenido intacto.
3. Atributos tipados: en el DOM todo atributo es un string. En el AST, `stroke-width` es un número con su unidad, `fill` es un color ya parseado (hex, rgb, hsl o nombre) y `d` es una secuencia de comandos de path tipados. Eso facilita la validación y las operaciones semánticas.

![Vista dividida del código SVG y el AST en SVGDO](/content/images/articles/pictkit-ast-code-split.png)
*Vista dividida en SVGDO: código SVG fuente a la izquierda y representación del AST generada por el parser a la derecha.*

### 3.2 Panel de propiedades: mutaciones puntuales del DOM

Al hacer clic sobre un elemento del lienzo, el motor realiza un hit-test contra los bounding boxes de los nodos, acelerado mediante un índice espacial (un R-tree sencillo que divide el `viewBox` en cuadrantes).

Con el nodo seleccionado, el panel de Apariencia expone sus propiedades editables y aplica los cambios así:

```javascript
function updateNodeProperty(astNode, property, newValue) {
  // 1. Validar el nuevo valor según el tipo de propiedad
  const validator = PROPERTY_VALIDATORS[property];
  if (validator && !validator(newValue)) {
    throw new Error(`Valor inválido para ${property}: ${newValue}`);
  }
  
  // 2. Actualizar el AST (fuente de verdad)
  astNode.attributes[property].value = newValue;
  
  // 3. Mutar solo el elemento DOM afectado — sin tocar el resto
  const domElement = astNode._domRef;
  domElement.setAttribute(property, newValue);
  
  // 4. El navegador hace el resto: repintado GPU solo de los píxeles afectados
  
  // 5. Marcar para historial de deshacer
  undoManager.push({
    undo: () => updateNodeProperty(astNode, property, oldValue),
    redo: () => updateNodeProperty(astNode, property, newValue)
  });
}
```

La clave está en el paso 3: `domElement.setAttribute(property, newValue)`. No se reconstruye el árbol DOM completo, no se invalida el layout de la página ni se provoca un reflow global. El motor de renderizado detecta qué propiedad visual ha cambiado y programa un repaint localizado. Si únicamente varía el color, la GPU actualiza una porción mínima del buffer.

Por eso puedes arrastrar el control de opacidad de 0 a 1 y ver la transición fluida sin perder fotogramas, en vez de esperar 200ms a que un servidor devuelva un bitmap nuevo por cada movimiento.

![Edición de propiedades de un nodo en SVGDO](/content/images/articles/pictkit-node-property-manipulation.png)
*El panel de Apariencia actualiza el DOM directamente desde JavaScript y delega el repintado a la GPU en menos de 16ms.*

### 3.3 Transformaciones afines con matrices 3×3

Al implementar rotación, escala y traslación en SVGDO se ve muy claro lo innecesario que resulta delegar esto a un backend. Muchas herramientas online mandan el archivo al servidor para que ImageMagick o librsvg recalculen coordenadas que el propio cliente puede multiplicar en nanosegundos.

Una transformación afín 2D se expresa mediante una matriz de 3×3:

```
| a  c  e |
| b  d  f |
| 0  0  1 |
```

Donde:
- `a`, `d` controlan la escala en X e Y
- `b`, `c` controlan el sesgo (skew)
- `e`, `f` controlan la traslación en X e Y

Por ejemplo, `transform="matrix(1.04, 0, 0, 1.04, 0.02, 45.20)"` indica una escala uniforme del 104%, sin sesgo, y una traslación de 0.02px en X y 45.20px en Y.

Para rotar un punto (x, y) alrededor del centro (cx, cy) un ángulo θ:

```javascript
function rotatePoint(x, y, cx, cy, angleRad) {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  
  // Trasladar al origen, rotar, trasladar de vuelta
  const dx = x - cx;
  const dy = y - cy;
  
  return {
    x: dx * cos - dy * sin + cx,
    y: dx * sin + dy * cos + cy
  };
}
```

Para evitar recalcular cada vértice en paths largos, SVGDO compone las transformaciones sobre la matriz del elemento. Si ya existía una matriz `T1` y se aplica una rotación `R`, el resultado es la multiplicación `R × T1`:

```javascript
function composeMatrices(a, b) {
  // a y b son matrices 3x3 almacenadas como arrays planos [a,c,e, b,d,f, 0,0,1]
  return [
    a[0]*b[0] + a[1]*b[3] + a[2]*b[6],  // a
    a[0]*b[1] + a[1]*b[4] + a[2]*b[7],  // c  
    a[0]*b[2] + a[1]*b[5] + a[2]*b[8],  // e
    a[3]*b[0] + a[4]*b[3] + a[5]*b[6],  // b
    a[3]*b[1] + a[4]*b[4] + a[5]*b[7],  // d
    a[3]*b[2] + a[4]*b[5] + a[5]*b[8],  // f
    0, 0, 1
  ];
}
```

Son tres filas de aritmética en coma flotante que la CPU resuelve en nanosegundos, exactamente las mismas cuentas que haría un servidor en un centro de datos, pero sin pagar la latencia de red ni la cola de ejecución.

Para transformaciones no afines (deformaciones libres o cambios de perspectiva), donde muchos editores sí recurren a un backend, SVGDO transforma directamente los puntos de control de las curvas de Bézier de cada path y regenera el atributo `d`. Exige algo más de CPU, pero funciona sin problemas en SVGs de varios miles de nodos.

### 3.4 Exportación a PNG y WebP mediante Canvas

En una arquitectura tradicional, exportar a PNG o WebP implica subir el SVG, levantar Headless Chrome (entre 200 y 500MB de RAM) o invocar ImageMagick/librsvg, rasterizar a un buffer, comprimir y enviar el resultado de vuelta.

En SVGDO la exportación completa ocurre en el cliente:

```javascript
async function exportToPNG(svgElement, scale = 2) {
  // 1. Serializar el SVG a Data URI
  const svgData = new XMLSerializer().serializeToString(svgElement);
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  
  // 2. Crear un Image y cargar el SVG
  const img = new Image();
  await new Promise((resolve, reject) => {
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });
  
  // 3. Pintar en un canvas con la escala deseada
  const canvas = document.createElement('canvas');
  const bbox = svgElement.getBBox();
  canvas.width = bbox.width * scale;
  canvas.height = bbox.height * scale;
  
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.drawImage(img, 0, 0);
  
  // 4. La GPU ya ha hecho el trabajo de rasterización vía drawImage().
  //    Ahora solo extraemos los bytes:
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  
  // 5. Limpiar
  URL.revokeObjectURL(url);
  
  return blob;
}
```

Puntos relevantes de esta implementación:

1. `ctx.drawImage()` aprovecha la GPU: al volcar un SVG en un contexto 2D de canvas, el navegador utiliza el mismo pipeline acelerado por hardware que emplea para pintar la página (en Chrome, Skia junto con la GPU). Rasterizar un SVG de 1000×1000 píxeles a escala 2x baja de los 10ms.
2. `canvas.toBlob()` es asíncrono porque el navegador puede delegar la compresión PNG a un hilo secundario y mantener la interfaz libre.
3. Formato y calidad en cliente: `canvas.toBlob()` admite directamente el tipo MIME y la calidad. PNG para bordes nítidos, WebP para menor peso, JPEG para compatibilidad.
4. Descarga local en una línea: basta crear un elemento `<a>` con `href = URL.createObjectURL(blob)` y `download = 'mi-archivo.png'`, ejecutar `click()` y liberar la URL. El archivo solo sale de la RAM al escribirse en tu disco.

![Rasterización local rápida en la GPU](/content/images/mind-blown.gif)
*Rasterizar vectores a 2x, 3x o 4x en la GPU local lleva menos tiempo que la propia ida y vuelta HTTP hacia un servidor cercano.*

---

## Métricas reales de rendimiento y coste

Estas pruebas se ejecutaron en un MacBook Pro M1 con 16GB de RAM, Chrome 125, conexión simétrica de fibra de 600Mbps y un servidor de referencia en AWS us-east-1 (mismo continente). El archivo de prueba fue un icono de 4.7KB compuesto por 14 elementos `<path>`, 3 grupos `<g>` anidados y un degradado lineal.

### Prueba 1: tiempo de apertura del archivo

| Métrica | Editor cloud tradicional | SVGDO |
|:---|:---|:---|
| TTFB (Time to First Byte) | 0ms (el archivo ya está en local) | 0ms (el archivo ya está en local) |
| Latencia de red | 800ms - 2.5s (según carga del servidor) | **0ms** (sin red, sin servidor) |
| Tiempo de parsing | Variable según backend y serialización | 0.3ms (parser) + 2ms (montaje DOM) |
| **Total hasta interactivo** | **3-5 segundos** | **< 50ms** |

La diferencia es de entre 60x y 100x. En uso diario, pasas de esperar a que la pestaña responda a abrir el archivo casi al instante.

### Prueba 2: latencia de edición al cambiar el relleno

Medida desde que sueltas el clic en el selector de color hasta que el cambio aparece en pantalla.

| Operación | Editor cloud | SVGDO |
|:---|:---|:---|
| RTT de red | 80-150ms | 0ms |
| Procesamiento en servidor | 50-200ms | 0ms |
| Actualización del DOM | Depende de cómo devuelva el resultado | **< 1ms** (`setAttribute`) |
| Repintado GPU | 8-16ms (al recibir datos) | **< 16ms** (inmediato) |
| **Total percibido** | **200-500ms** | **Instantáneo (< 16ms)** |

Aunque 200-500ms parezcan poco sobre el papel, superan el umbral de 100ms a partir del cual el usuario percibe retraso. Por debajo de 16ms, la respuesta se siente igual que en una aplicación nativa.

### Prueba 3: exportación a PNG 2x (~240KB)

| Paso | Editor cloud | SVGDO |
|:---|:---|:---|
| Subida del SVG | Ya estaba en el servidor | No necesaria |
| Renderizado | 1-3s (Headless Chrome o librsvg) | **8ms** (GPU vía canvas) |
| Compresión PNG | 50-200ms | **15ms** (`canvas.toBlob`) |
| Descarga | 500ms - 2s (streaming HTTP) | **< 1ms** (blob URL local) |
| **Total** | **2-5 segundos** | **< 30ms** |

### Comparativa de coste de infraestructura

| Concepto | Editor cloud (10K usuarios/mes) | SVGDO (usuarios ilimitados) |
|:---|:---|:---|
| Servidores de aplicación | $200-600/mes | **$0** |
| Balanceador de carga | $30-80/mes | **$0** |
| Almacenamiento temporal | $50-200/mes | **$0** |
| Ancho de banda de salida | $100-500/mes | **$0 (solo HTML/JS inicial)** |
| Coste marginal por usuario | Alto | **Cero** |

Con una arquitectura puramente frontend, la factura de servidores no crece con el número de usuarios porque cada persona aporta su propio hardware de cómputo y memoria.

---

## Qué contrapartidas tiene este enfoque

Ejecutarlo todo en el navegador tiene límites reales que conviene tener presentes.

### Peso inicial del bundle

Incluir un parser SVG propio, multiplicación de matrices, historial de deshacer y hit-testing espacial aumenta el tamaño del JavaScript respecto a un cliente ligero que delega en una API. Aplicamos tree-shaking y code splitting para cargar el parser bajo demanda al abrir un fichero, aunque la descarga inicial sigue siendo mayor.

Aun así, el balance compensa: un bundle cacheado de 200-300KB que se baja una sola vez rinde mucho mejor que 100KB acompañados de llamadas constantes al servidor. A partir de la segunda interacción ya sales ganando.

### Límites de memoria y tamaño en el navegador

Parsear un SVG de 50MB en el hilo principal congela la interfaz. Para ficheros pesados movemos el parsing a un Web Worker y dividimos el renderizado, pero en la práctica los navegadores empiezan a sufrir por encima de unos ~20MB.

Para el 99.7% de los casos habituales (iconos, ilustraciones, gráficos web), los archivos oscilan entre 1KB y 2MB. Si trabajas con mapas catastrales gigantes en SVG, conviene una herramienta específica con renderizado por tiles.

### Diferencias de renderizado entre navegadores

Firefox, Chrome y Safari difieren en detalles como el antialiasing de texto, la gestión del espacio de color o los valores que devuelve `getBBox()`. Esto obliga a mantener pequeñas capas de normalización por motor.

Lo cubrimos con tests visuales automatizados en Playwright que comparan capturas entre navegadores. No elimina cada matiz, pero resulta mucho más manejable que depurar discrepancias en un entorno de renderizado remoto.

---

## Cuándo tiene sentido usar backend y cuándo no

La arquitectura cliente-servidor encaja muy bien cuando manejas volúmenes de gigabytes, entrenas modelos de aprendizaje automático o sincronizas estado en tiempo real entre cientos de usuarios.

Para editar un documento XML vectorial como un SVG, el servidor suele sobrar. Mover la lógica al backend añade cientos de milisegundos por interacción, incrementa el coste operativo y obliga al usuario a compartir archivos que no deberían salir de su máquina.

La lógica de SVGDO se resume en unos pocos principios prácticos:

- Ejecutar el código donde ya residen los datos.
- Garantizar la privacidad por arquitectura, evitando transmisiones innecesarias.
- Medir la fluidez en fotogramas por segundo en lugar de tiempos de respuesta HTTP.
- Escalar sin disparar el gasto en servidores.

Más allá de qué editor elijas, antes de enviar un archivo al backend merece la pena comprobar si el navegador puede procesarlo directamente. Cuando la respuesta es sí, conviene tener una razón técnica de peso para no hacerlo en local.

---

*Si quieres revisar el código fuente o proponer mejoras, puedes encontrar SVGDO en [GitHub](https://svgdo.com). También son bienvenidos los issues para debatir en qué casos concretos sigue mereciendo la pena procesar gráficos en servidor.*
