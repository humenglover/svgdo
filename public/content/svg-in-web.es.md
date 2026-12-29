# 5 formas de usar SVG en la web y cuándo elegir cada una

Un error habitual en proyectos frontend es tratar un archivo SVG igual que un JPG o un PNG: se recibe del equipo de diseño, se mete en una etiqueta `<img>` y se da por resuelto.

El problema aparece enseguida cuando producto pide que el icono cambie a azul al pasar el cursor por encima. Un SVG cargado dentro de `<img>` queda aislado del documento, así que el `:hover` del CSS no puede acceder a su `fill`. Al final toca pedir otra exportación en azul y el repositorio se llena de archivos duplicados como `icon-home-default.svg` e `icon-home-active.svg`.

Un SVG no es un mapa de bits, sino un documento XML con nodos que el navegador puede interpretar. Aquí tienes las 5 formas más comunes de integrarlo en una página web, sus ventajas reales y cuándo conviene evitar cada una.

## 1. SVG en línea (inline SVG) para componentes de UI

Insertar el SVG en línea consiste en copiar el bloque `<svg>...</svg>` directamente dentro de tu HTML o JSX.

```html
<button class="nav-btn">
  <svg viewBox="0 0 24 24" class="icon-home">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
  </svg>
  Inicio
</button>
```

Es la opción más habitual en frameworks frontend modernos porque el gráfico pasa a formar parte del DOM. Así puedes cambiar colores desde tu CSS externo con `.icon-home:hover path { fill: #3b82f6; }`, controlar animaciones con JavaScript y ahorrar solicitudes HTTP adicionales, todo sin mantener dos versiones del mismo icono.

![Copia del código inline SVG desde la vista dividida](/content/images/inline-svg-copy.png)

*La vista dividida de SVGDO permite copiar el código SVG ya comprimido y listo para pegar directamente en tu plantilla.*

Limitación principal: si el SVG es una ilustración muy compleja con miles de líneas, pegarlo en línea engorda el HTML y ralentiza el análisis inicial de la página. Además, el navegador no puede cachearlo por separado porque viaja incrustado en el documento.

## 2. Etiqueta `<img>` para ilustraciones sin interacción

La forma más directa y conocida de mostrar un SVG es referenciarlo como cualquier otra imagen:

```html
<img src="/assets/hero-illustration.svg" alt="Hermosa Ilustración" />
```

Cuando se trata de ilustraciones grandes que no necesitan interacción ni cambios dinámicos de color, esta es la alternativa más práctica. El navegador la cachea de forma independiente y te permite aplicar `loading="lazy"` para diferir su carga.

Limitación principal: funciona como un contenedor cerrado. No la uses para iconos de interfaz que deban cambiar de color según el estado del componente.

## 3. Fondo CSS para elementos decorativos

Si el SVG solo cumple una función visual, como una textura de fondo o un detalle ornamental sin valor semántico, lo más limpio es cargarlo desde CSS:

```css
.card-header {
  background-image: url('/assets/pattern.svg');
  background-repeat: repeat;
}
```

De este modo separas los estilos de la estructura HTML y evitas añadir ruido a los lectores de pantalla cuando el gráfico no aporta información relevante.

Limitación principal: tampoco puedes modificar su color directamente desde CSS. Una solución moderna es combinar `mask-image` con `background-color`, aunque añade complejidad extra en los estilos y tiene menos soporte en navegadores antiguos.

## 4. Data URI (Base64) para iconos muy pequeños

En proyectos antiguos es fácil encontrar el SVG codificado en Base64 directamente dentro de la hoja de estilos:

```css
.icon {
  background: url('data:image/svg+xml;base64,PHN2ZyB4bWxucz...');
}
```

En la época de HTTP/1.1 se recurría mucho a esta técnica para reducir el número de conexiones simultáneas. Con la multiplexación de HTTP/2 esa ventaja dejó de compensar en la mayoría de los casos: Base64 aumenta el tamaño del archivo en un 33% e infla el CSS, que sí bloquea el renderizado inicial de la página.

Cuándo sí tiene sentido: solo para gráficos minúsculos, por ejemplo un indicador de carga de menos de 1KB, dentro de una librería de componentes donde no quieres depender de rutas externas.

## 5. Sprite SVG con `<use>` para bibliotecas de iconos

Si tu aplicación tiene 100 iconos y quieres cambiar sus colores desde CSS sin repetir 100 bloques XML en el HTML, conviene usar un sprite SVG con `<use>`.

El funcionamiento es sencillo: agrupas todos los iconos dentro de `<defs>` en un único archivo `icons.svg` y asignas un `id` único a cada uno.

```html
<!-- En tu código de negocio, solo necesitas esta referencia minimalista -->
<svg class="icon">
  <use href="/assets/icons.svg#icon-user"></use>
</svg>
```

![Biblioteca de iconos agrupada en un sprite SVG](/content/images/icon-library-sprite.png)

*Al consolidar los iconos en un sprite, como en la biblioteca de SVGDO, puedes reutilizarlos en todo el proyecto aprovechando la caché del navegador.*

El navegador descarga `icons.svg` una sola vez y lo guarda en caché. Después, cada referencia por `#id` mantiene el HTML ligero y te sigue permitiendo ajustar propiedades como `fill` y `stroke` desde CSS. Por eso muchas librerías de UI y sistemas de diseño generan estos sprites automáticamente durante el build con plugins de Webpack o Vite.

## Qué método elegir según el caso

Para decidir rápido en un proyecto real:

1. Iconos interactivos de UI (navegación, botones): usa SVG en línea o un sprite SVG con `<use>`. Permiten cambiar colores con CSS y evitan peticiones innecesarias.
2. Ilustraciones editoriales y banners grandes: usa la etiqueta `<img>`. Aprovechas la caché independiente y la carga diferida sin penalizar el peso del HTML.
3. Texturas de fondo y adornos sin significado semántico: colócalos como fondo CSS para mantener limpio el DOM.
4. Data URI (Base64): resérvalo para piezas muy pequeñas en paquetes aislados.

En cuanto dejas de ver el SVG como una imagen estática y lo tratas como parte del documento, elegir la técnica de carga adecuada se vuelve bastante evidente.

### Guías relacionadas

- [Fundamentos de SVG](/resources/svg-basics)
- [Optimización y minificación de SVG](/resources/svg-optimization)
