# A Practical Guide to SVG: From Basic Shapes to Native Animation

*A hands-on walkthrough of how SVG works in the browser, with live rendered examples for every concept.*

Most front-end developers and designers end up having mixed feelings about SVG (Scalable Vector Graphics). You can scale it to any size, keep file sizes small, and style or animate it with CSS and JavaScript. Then you open an exported file in a code editor, see a wall of `<path d="M... C... Z">`, and immediately close the tab.

<div align="center">
  <img src="/content/images/angry-typing.gif" alt="Frustrated developer typing at a keyboard" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

That syntax looks dense until you see the handful of commands underneath it. This guide walks through SVG from a blank canvas up to paths, coordinate systems, gradients, filters, and native animation, with working code and live browser output at each step.

## Chapter 1: What SVG Is (and When to Pick It Over PNG)

Under the hood, an SVG is just an XML file. Like HTML, you can open it in any text editor and describe graphics with tags and attributes.

The difference from PNG comes down to how the image is stored. A PNG is a raster image (a bitmap grid of pixels). Zoom in far enough and individual pixels show up as blocky squares. An SVG is a vector image that stores instructions instead, such as "draw a circle with radius 5 at (10, 10)." Whenever you zoom or resize, the browser recalculates the geometry and paints it cleanly at the new resolution.

### 1.1 Your First SVG

Start with the smallest possible example: an empty canvas.

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <!-- We'll draw here -->
</svg>
```

**Live rendering**
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;"></svg>

Nothing is inside it yet, so you just see the styled background box.

---

## Chapter 2: Basic Shapes

SVG ships with a set of primitive elements for common geometric shapes.

### 2.1 Rectangle `<rect>`

`<rect>` draws a rectangle using a few straightforward attributes:
- `x`, `y`: Coordinates of the top-left corner (in SVG, `(0, 0)` is the top-left).
- `width`, `height`: Dimensions of the rectangle.
- `fill`: Fill color.
- `rx`, `ry`: Corner radius for rounded corners.

```html
<svg width="300" height="150" style="background: #f0f4f8; border-radius: 12px;">
  <rect x="50" y="25" width="200" height="100" rx="20" fill="#FF7F50" />
</svg>
```

**Live rendering**
<svg width="300" height="150" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <rect x="50" y="25" width="200" height="100" rx="20" fill="#FF7F50" />
</svg>

A single line of markup gives you a rounded orange rectangle, with less boilerplate than drawing the same shape on a `<canvas>`.

### 2.2 Circle `<circle>`

Circles take even fewer attributes:
- `cx`, `cy`: Coordinates of the center point.
- `r`: Radius.

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <circle cx="100" cy="100" r="60" fill="#4169E1" stroke="#FFD700" stroke-width="10" />
</svg>
```

*This example also adds `stroke` for the outline color and `stroke-width` for its thickness.*

**Live rendering**
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <circle cx="100" cy="100" r="60" fill="#4169E1" stroke="#FFD700" stroke-width="10" />
</svg>

Once you can place rectangles and circles by coordinates, you already have a working mental model for SVG layout.

<div align="center">
  <img src="/content/images/spongebob-rainbow.gif" alt="Celebration animation with a rainbow" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

### 2.3 Ellipse `<ellipse>`, Polygon `<polygon>`, and Line `<line>`

Three more primitives cover most remaining basic geometry:
- `ellipse`: Like `circle`, split into horizontal radius `rx` and vertical radius `ry`.
- `line`: Draws a straight segment from `(x1, y1)` to `(x2, y2)`.
- `polygon`: Takes a list of `points="x,y x,y x,y"` and connects them into a closed shape.

Here are all three in one SVG:

```html
<svg width="400" height="200" style="background: #1e1e2f; border-radius: 12px;">
  <!-- Ellipse -->
  <ellipse cx="80" cy="100" rx="50" ry="80" fill="#00FF7F" />
  
  <!-- Line -->
  <line x1="160" y1="20" x2="240" y2="180" stroke="#FF1493" stroke-width="8" stroke-linecap="round" />
  
  <!-- Polygon (a triangle) -->
  <polygon points="320,20 270,180 370,180" fill="#00BFFF" />
</svg>
```

**Live rendering**
<svg width="400" height="200" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <ellipse cx="80" cy="100" rx="50" ry="80" fill="#00FF7F" />
  <line x1="160" y1="20" x2="240" y2="180" stroke="#FF1493" stroke-width="8" stroke-linecap="round" />
  <polygon points="320,20 270,180 370,180" fill="#00BFFF" />
</svg>

Those primitives handle a surprising share of everyday SVG work (roughly 80% of simple UI graphics). The rest almost always involves `<path>`.

---

## Chapter 3: Understanding `<path>`

When you export an icon from Figma or Illustrator, you rarely see `rect` or `circle`. Design tools usually flatten everything into `<path>` elements.

`<path>` can draw any shape using a single `d` attribute (short for "data") containing a sequence of drawing commands. There is one naming rule to keep in mind:
- **Uppercase letters**: Absolute coordinates, measured from the canvas origin `(0, 0)`.
- **Lowercase letters**: Relative coordinates, measured from the current pen position.

### 3.1 Move (M/m) and Line (L/l)

Start with the straight-line commands:
- `M x y` (Move to): Lift the pen and jump to `(x, y)` without drawing.
- `L x y` (Line to): Draw a straight line from the current point to `(x, y)`.
- `H x` / `V y`: Draw a horizontal or vertical line to the given coordinate.
- `Z` / `z` (Close path): Draw a line back to the starting point of the subpath.

Here is a simple house outline built from those commands:

```html
<svg width="200" height="200" style="background: #282c34; border-radius: 12px;">
  <!--
    1. M 100 30 -> Move to the peak
    2. L 170 100 -> Draw line to the right eave
    3. L 150 100 -> Step back to the right wall corner
    4. L 150 170 -> Draw down the right wall
    5. L 50 170 -> Draw left across the floor
    6. L 50 100 -> Draw up the left wall
    7. L 30 100 -> Extend out to the left eave
    8. Z -> Close back to the peak
  -->
  <path d="M 100 30 L 170 100 L 150 100 L 150 170 L 50 170 L 50 100 L 30 100 Z" 
        fill="#E06C75" stroke="#ABB2BF" stroke-width="4" stroke-linejoin="round" />
</svg>
```

**Live rendering**
<svg width="200" height="200" style="background: #282c34; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 100 30 L 170 100 L 150 100 L 150 170 L 50 170 L 50 100 L 30 100 Z" 
        fill="#E06C75" stroke="#ABB2BF" stroke-width="4" stroke-linejoin="round" />
</svg>

If you read the `d` string one command at a time, you can trace the shape on graph paper in your head.

### 3.2 Bezier Curves (C/Q) and Arcs (A)

For smooth curves, `<path>` adds three command types:
- `C x1 y1, x2 y2, x y` (Cubic Bezier): Uses two control points to shape the curve between the current point and `(x, y)`.
- `Q x1 y1, x y` (Quadratic Bezier): Uses a single control point.
- `A rx ry x-axis-rotation large-arc-flag sweep-flag x y` (Arc): Draws an elliptical arc. It has seven parameters and is the hardest command to read by eye.

Two quadratic Bezier commands are enough to draw a leaf:

```html
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px;">
  <!--
    M 50 150: Start at bottom-left
    Q 50 50, 150 50: Control point at top-left (50,50), end at top-right (150,50)
    Q 150 150, 50 150: Control point at bottom-right (150,150), end back at start (50,150)
  -->
  <path d="M 50 150 Q 50 50, 150 50 Q 150 150, 50 150" 
        fill="#98C379" stroke="#3E4451" stroke-width="4" />
</svg>
```

**Live rendering**
<svg width="200" height="200" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 50 150 Q 50 50, 150 50 Q 150 150, 50 150" 
        fill="#98C379" stroke="#3E4451" stroke-width="4" />
</svg>

### 3.3 Hands-On: Drawing a Complete Logo

Putting paths, basic shapes, and transforms together, here is how the SVGDO logo is constructed from five elements:

```html
<svg width="120" height="120" viewBox="0 0 120 120" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- Main connecting line (Bezier curve) -->
  <path d="M 22 58 C 45 90, 65 15, 95 35" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"></path>
  
  <!-- Orange center module -->
  <rect x="42" y="65" width="12" height="12" rx="2" fill="#f97316" stroke="#1e293b" stroke-width="3"></rect>
  
  <!-- Blue nodes on both ends -->
  <circle cx="22" cy="58" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <circle cx="95" cy="35" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  
  <!-- Cursor pointer icon (grouped, transformed, and rotated) -->
  <g transform="translate(68, 48) scale(2.4) rotate(-8)">
    <path d="M 0,0 L 0,14 L 3.5,10.5 L 6.5,17 L 9,15.5 L 6,9 L 10.5,9 Z" fill="#2dd4bf" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"></path>
  </g>
</svg>
```

**Live rendering**
<svg width="120" height="120" viewBox="0 0 120 120" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 22 58 C 45 90, 65 15, 95 35" fill="none" stroke="#1e293b" stroke-width="4.5" stroke-linecap="round"></path>
  <rect x="42" y="65" width="12" height="12" rx="2" fill="#f97316" stroke="#1e293b" stroke-width="3"></rect>
  <circle cx="22" cy="58" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <circle cx="95" cy="35" r="6" fill="#818cf8" stroke="#1e293b" stroke-width="3"></circle>
  <g transform="translate(68, 48) scale(2.4) rotate(-8)">
    <path d="M 0,0 L 0,14 L 3.5,10.5 L 6.5,17 L 9,15.5 L 6,9 L 10.5,9 Z" fill="#2dd4bf" stroke="#1e293b" stroke-width="1.8" stroke-linejoin="round"></path>
  </g>
</svg>

With paths, primitives, and transforms, you have everything needed to build crisp, editable vector marks right in markup.

<div align="center">
  <img src="/content/images/mind-blown.gif" alt="Surprised reaction animation" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>

---

## Chapter 4: How the SVG Coordinate System and `viewBox` Work

If you paste an SVG into a project and it shows up oversized, clipped in half, or completely invisible, the mismatch is almost always between `width`/`height` and `viewBox`.

### 4.1 `width`/`height` vs `viewBox`

On the outer `<svg>` element, `width` and `height` define the viewport: the physical box the SVG occupies on the page, much like the size of a window frame.

`viewBox="min-x min-y width height"` defines the internal coordinate space visible through that viewport. Changing `viewBox` pans and zooms what you see through the window without rewriting the shapes inside.

```html
<!-- Physical space is 200x200, but the internal coordinate system is mapped to 0 through 100 -->
<svg width="200" height="200" viewBox="0 0 100 100" style="background: #e2e8f0; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- In this internal coordinate system, draw a rectangle 50 units wide and tall -->
  <!-- Since the max internal coordinate is 100, this rectangle takes up half the physical window! -->
  <rect x="0" y="0" width="50" height="50" fill="#3b82f6" />
</svg>
```

**Live rendering**
<svg width="200" height="200" viewBox="0 0 100 100" style="background: #e2e8f0; border-radius: 12px; display: block; margin: 20px auto;">
  <rect x="0" y="0" width="50" height="50" fill="#3b82f6" />
</svg>

Even though the `rect` has `width="50"` in SVG units, it fills half of the 200px viewport, so it renders at 100 pixels wide. Keeping a `viewBox` on every SVG is what lets icons scale cleanly across containers of any size.

---

## Chapter 5: Reusing SVG Elements with `<g>`, `<defs>`, and `<use>`

Just as you extract repeated UI into components in HTML, SVG lets you group and reuse geometry instead of duplicating long `<path>` strings.

### 5.1 Grouping with `<g>`

`<g>` stands for group. Wrapping related elements in `<g>` keeps markup organized and lets you apply shared attributes like `transform`, `fill`, or `opacity` to the whole group at once. In the SVGDO logo above, `<g>` rotated and scaled the cursor pointer as a single unit.

### 5.2 Defining and Reusing with `<defs>` and `<use>`

Anything placed inside `<defs>` (definitions) is stored without being rendered on screen. You can then stamp instances of it wherever you need them using `<use href="#id">`.

That makes repeating motifs (grids, starfields, icon sprites) much cleaner to maintain:

```html
<svg width="300" height="150" style="background: #1e1e2f; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- Define a star component -->
  <defs>
    <g id="star">
      <polygon points="10,0 13,7 20,7 15,12 17,20 10,15 3,20 5,12 0,7 7,7" fill="#FCD34D" />
    </g>
  </defs>

  <!-- Summon stars like crazy, placing them at different positions -->
  <use href="#star" x="30" y="30" transform="scale(1.5)" />
  <use href="#star" x="100" y="80" transform="scale(0.8)" />
  <use href="#star" x="150" y="20" transform="scale(2)" />
  <use href="#star" x="220" y="60" transform="scale(1.2)" />
  <use href="#star" x="260" y="100" />
</svg>
```

**Live rendering**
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

Reusing definitions keeps the file smaller and avoids forcing the browser to parse duplicate geometry.

---

## Chapter 6: Working with Text: `<text>` and `<textPath>`

SVG has full support for real text. Unlike text converted to outlines, `<text>` elements remain selectable, searchable, and indexable by search engines, and they can follow arbitrary paths.

### 6.1 Basic Text Rendering

```html
<svg width="300" height="100" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- Note: the text's y coordinate is the baseline of the text -->
  <text x="150" y="55" font-size="32" font-family="sans-serif" font-weight="bold" fill="#ec4899" text-anchor="middle">
    Hello SVG Text!
  </text>
</svg>
```

**Live rendering**
<svg width="300" height="100" style="background: #f0f4f8; border-radius: 12px; display: block; margin: 20px auto;">
  <text x="150" y="55" font-size="32" font-family="sans-serif" font-weight="bold" fill="#ec4899" text-anchor="middle">
    Hello SVG Text!
  </text>
</svg>

### 6.2 Text Along a Path with `<textPath>`

Setting text along an arbitrary curve takes a lot of manual positioning in CSS. In SVG, you define a path in `<defs>` and point `<textPath>` at its `id`:

```html
<svg width="300" height="150" style="background: #1e293b; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <!-- Define a curved path and give it an ID -->
    <path id="curve" d="M 30 100 Q 150 20, 270 100" fill="transparent" stroke="#334155" />
  </defs>
  
  <!-- Draw the curve so you can see the path -->
  <use href="#curve" />
  
  <!-- Make text follow the curve -->
  <text font-size="18" fill="#38bdf8" font-weight="bold">
    <textPath href="#curve" startOffset="50%" text-anchor="middle">
      Sensuous text flowing along a curve
    </textPath>
  </text>
</svg>
```

**Live rendering**
<svg width="300" height="150" style="background: #1e293b; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <path id="curve" d="M 30 100 Q 150 20, 270 100" fill="transparent" stroke="#334155" />
  </defs>
  <use href="#curve" />
  <text font-size="18" fill="#38bdf8" font-weight="bold">
    <textPath href="#curve" startOffset="50%" text-anchor="middle">
      Sensuous text flowing along a curve
    </textPath>
  </text>
</svg>

---

## Chapter 7: Gradients and Filters

Flat fills work well for icons, but SVG also supports gradients, blurs, shadows, and composite filters directly in markup.

### 7.1 Linear Gradient `<linearGradient>`

Like reusable shapes, gradients live inside `<defs>` and are referenced by `id` via `url(#id)`.

```html
<svg width="300" height="120" style="background: #f8fafc; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <linearGradient id="cyberGradient" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ec4899" />
      <stop offset="100%" stop-color="#8b5cf6" />
    </linearGradient>
  </defs>
  
  <!-- Apply the gradient to a rounded rectangle's fill attribute -->
  <rect x="20" y="20" width="260" height="80" rx="40" fill="url(#cyberGradient)" />
  
  <text x="150" y="65" font-size="24" font-weight="bold" fill="#ffffff" text-anchor="middle">
    Cyberpunk Gradient
  </text>
</svg>
```

**Live rendering**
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

### 7.2 Glow Effects with `<filter>`

Combining `<feGaussianBlur>` and `<feMerge>` lets you layer multiple blur passes behind the original graphic to create a neon glow:

```html
<svg width="300" height="150" style="background: #0f172a; border-radius: 12px; display: block; margin: 20px auto;">
  <defs>
    <!-- Define the glow filter -->
    <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
      <!-- Apply Gaussian blur to the graphic -->
      <feGaussianBlur in="SourceGraphic" stdDeviation="5" result="blur1" />
      <feGaussianBlur in="SourceGraphic" stdDeviation="15" result="blur2" />
      
      <!-- Merge the original graphic with the blur results -->
      <feMerge>
        <feMergeNode in="blur2" />
        <feMergeNode in="blur1" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
  
  <!-- Draw a glowing text -->
  <text x="150" y="85" font-size="36" font-weight="900" font-family="monospace" fill="#22d3ee" text-anchor="middle" filter="url(#neonGlow)">
    NEON
  </text>
</svg>
```

**Live rendering**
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

## Chapter 8: Native SVG Animation with SMIL

CSS handles most SVG transitions well, and SVG also includes its own declarative animation syntax based on SMIL (Synchronized Multimedia Integration Language). Because the animation lives inside the SVG itself, it runs even when the SVG is embedded as a standalone file with no external stylesheet or script.

### 8.1 Basic Property Animation

This example rotates a sun continuously with `<animateTransform>` and swaps its center color on hover using `<set>`:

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

**Live rendering (hover over the center of the sun)**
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

No JavaScript or external CSS is involved. The interaction and rotation are self-contained inside the `<svg>` element.

### 8.2 Line-Drawing Animation with `stroke-dasharray`

One of the most recognizable SVG effects is animating a path so it looks like it is being drawn in real time. It relies on two properties:
- `stroke-dasharray`: Turns a solid stroke into alternating dashes and gaps. Setting the dash length equal to (or larger than) the total path length creates one full-length dash followed by one full-length gap.
- `stroke-dashoffset`: Shifts where the dash pattern begins. Animating that offset from the path length down to `0` pulls the stroke into view.

```html
<svg width="300" height="150" style="background: #000; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- A sensuous sine wave curve -->
  <path d="M 20 75 Q 70 20, 150 75 T 280 75" fill="transparent" stroke="#00FFFF" stroke-width="6" stroke-linecap="round" stroke-dasharray="600" stroke-dashoffset="600">
    <animate attributeName="stroke-dashoffset" values="600;0;600" dur="4s" repeatCount="indefinite" />
  </path>
</svg>
```

**Live rendering**
<svg width="300" height="150" style="background: #000; border-radius: 12px; display: block; margin: 20px auto;">
  <path d="M 20 75 Q 70 20, 150 75 T 280 75" fill="transparent" stroke="#00FFFF" stroke-width="6" stroke-linecap="round" stroke-dasharray="600" stroke-dashoffset="600">
    <animate attributeName="stroke-dashoffset" values="600;0;600" dur="4s" repeatCount="indefinite" />
  </path>
</svg>

### 8.3 Motion Along a Path with `<animateMotion>`

Moving an element along an arbitrary curve used to require calculating coordinates frame by frame in JavaScript. `<animateMotion>` handles it directly in markup:

```html
<svg width="300" height="150" style="background: #f0fdf4; border-radius: 12px; display: block; margin: 20px auto;">
  <!-- Draw the motion path as a reference -->
  <path id="motionPath" d="M 20 75 Q 150 -50, 280 75 Q 150 200, 20 75" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5,5" />
  
  <!-- This dot will follow the trajectory -->
  <circle r="8" fill="#10b981">
    <animateMotion dur="3s" repeatCount="indefinite">
      <mpath href="#motionPath" />
    </animateMotion>
  </circle>
</svg>
```

**Live rendering**
<svg width="300" height="150" style="background: #f0fdf4; border-radius: 12px; display: block; margin: 20px auto;">
  <path id="motionPath" d="M 20 75 Q 150 -50, 280 75 Q 150 200, 20 75" fill="none" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="5,5" />
  <circle r="8" fill="#10b981">
    <animateMotion dur="3s" repeatCount="indefinite">
      <mpath href="#motionPath" />
    </animateMotion>
  </circle>
</svg>

---

## Chapter 9: Where to Go From Here

That covers the core pieces of SVG: basic shapes, `<path>` commands, `viewBox` coordinates, reusable `<defs>` and `<use>` blocks, text on paths, gradients, filters, and native SMIL animations. If you worked through the examples, an exported icon file should look a lot less cryptic next time you open one.

Every effect in this guide runs on built-in browser features, with no third-party animation library required. When you want to experiment further, try tweaking a `viewBox`, adjusting Bezier control points by hand, or combining a `<filter>` with a `stroke-dashoffset` animation in a quick prototype.

<div align="center">
  <img src="/content/images/cat-typing.gif" alt="Cat typing quickly on a keyboard" style="border-radius: 12px; max-width: 100%; margin: 20px auto; display: block;" />
</div>
