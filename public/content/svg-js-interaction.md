# SVG + JS Interaction: Clickable, Draggable, and Highlightable Vectors

If you need to build an interactive graphic like a server room topology map, a theater seating chart, or a lightweight poster editor, the first instinct is often to reach for Canvas or install a large library such as Fabric.js or Konva.

When all you need is clicking, dragging, and highlighting elements, plain SVG and JavaScript are usually enough. There are no heavy dependencies to ship and no separate rendering context to manage, because SVG lives right inside the DOM.

Here is how the pieces fit together if you want to build those interactions from scratch.

---

## Inline SVG is part of the DOM

Most of us are used to dropping SVG onto a page with `<img src="logo.svg" />`. Loaded that way, the browser treats the file as a self-contained image. You can't query nodes inside it or attach a click listener to a specific shape.

To make an SVG interactive, inline it directly into your HTML:

```html
<div id="editor">
  <svg viewBox="0 0 800 600">
    <circle cx="100" cy="100" r="50" fill="red" />
    <path d="M..." fill="blue" />
  </svg>
</div>
```

Once those nodes are in the DOM tree, `<circle>` and `<path>` behave much like `<div>` or `<button>`. You can grab them with `document.querySelector('circle')`, wire up events with `addEventListener`, and style hover states in CSS.

Everything else in this article relies on that.

---

## Assigning stable IDs to SVG elements

Suppose a designer exports a complex SVG from Figma with hundreds of overlapping paths. Most elements won't have an `id`, and the ones that do often carry unhelpful labels like `Rectangle_12_copy`.

If you're building an editor, you need a reliable way to know which element the user clicked. Before rendering the SVG into your editor container, run a quick traversal script that tags every visual primitive (`path`, `rect`, `circle`, `ellipse`, `polygon`, `line`) with a unique identifier such as `data-editor-id`.

![Tagging SVG elements with data-editor-id attributes](/content/images/interaction-code.png)

> **Warning:** Skip anything inside `<defs>`, `<clipPath>`, or `<mask>`. Those are rendering definitions rather than visible shapes a user can drag around. Also be careful with `<g>` group elements: transforms (`transform`) often live on the group, so dragging usually means moving the whole group rather than an individual child inside it.

---

## Click selection: event bubbling and thin strokes

Because SVG elements are DOM nodes, attaching a pointer listener looks straightforward:

```javascript
element.addEventListener('pointerdown', (e) => {
  console.log('I was selected!', e.target);
});
```

In practice, two issues show up almost immediately.

First is event bubbling. Clicking a shape fires the event on that `<path>`, then bubbles up to its parent `<g>`, and finally reaches the outer `<svg>`. Editors commonly put a listener on the `<svg>` itself to clear the selection when the user clicks empty canvas space. Without `e.stopPropagation()` on the shape's handler, clicking an element selects it and then immediately deselects it in the same tick.

Second is hit-testing thin strokes. A hairline path with `stroke-width="1"` is frustrating to click accurately with a mouse. A common SVG pattern is to layer a transparent (`stroke="transparent"`), much wider (for example, `stroke-width="20"`) duplicate path directly over the visible stroke to act as its hit target.

![SVG click bubbling and transparent hit-area overlay](/content/images/svg-interaction.png)

---

## Dragging elements in SVG coordinates

The basic drag flow is familiar: record the starting point on `pointerdown`, compute the movement delta on `pointermove`, and clean up on `pointerup`.

The catch in SVG is coordinates. If you take the raw screen pixel delta from the mouse event and add it directly to an element's `x` and `y` attributes, the element jumps to the wrong place. Screen pixels and internal SVG coordinates rarely line up one-to-one. The SVG may have a `viewBox`, the page may be zoomed, and the element may sit inside nested `<g>` groups with transforms like `transform: scale(0.5)`.

To translate between the two spaces, use `getScreenCTM()`. It returns the Current Transform Matrix between the element and the screen, letting you convert screen deltas into the element's local SVG units:

```javascript
// Get the current element's transform matrix
const ctm = element.getScreenCTM();
// Convert screen delta to actual SVG coordinate delta
const svgDx = screenDx / ctm.a;
const svgDy = screenDy / ctm.d;
```

This is the core of the dragging engine we built for [SVGDO](/). As long as you divide by the matrix scale factors, the dragged shape tracks the cursor accurately regardless of zoom level or nested groups.

---

## Highlighting selected elements with a bounding box

Once a user selects a shape, they need clear visual feedback.

![SVG selection bounding box highlight](/content/images/clean-highlight-demo.png)

The quickest shortcut is changing the element's own `stroke` to bright blue. The downside is that you mutate the designer's styling and have to track and restore the original stroke color on deselection.

A cleaner approach is to draw a separate bounding box overlay. Measure the selected element using `getBoundingClientRect()`, then render a dynamic `<rect>` with no fill and a bright blue stroke over it. From there, adding four small corner dots gives you familiar resize handles without touching the underlying graphic.

## Putting the pieces together

Every interaction here relies on standard DOM APIs and a single transform matrix call. When you don't need the full feature set of a third-party canvas library, understanding how SVG handles the DOM, hit targets, and coordinate spaces is enough to build a fast, lightweight editor directly in the browser.

---

### Related Guides

- [Advanced SVG Animation & Path Morphing](/resources/svg-advanced-animation)
- [SVG Filters & Visual Effects Guide](/resources/svg-filters-and-effects)
