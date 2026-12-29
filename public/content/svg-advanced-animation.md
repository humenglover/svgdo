# SVG Stroke Animation and Path Morphing: A Practical Guide

A lot of frontend developers assume SVG animation stops at spinning icons or changing a hover fill. In practice, two other techniques do most of the heavy lifting behind animated logos, self-drawing chart lines, and scroll-linked illustrations: stroke-dashoffset line drawing and path morphing.

If you have already handled basics like `transform-box: fill-box` (covered in our SVG Animation Pitfalls guide), this article goes a step further into how these two techniques actually work and how to ship them without dropping frames.

![SVG path rendered with stroke-dashoffset animation](/content/images/svg-advanced-animation-1.jpg)
*Animating `stroke-dashoffset` makes any stroked SVG path appear to draw itself frame by frame.*

## How Stroke Animation Works: Revealing Instead of Drawing

The trick behind SVG line drawing is that the browser is not appending new path segments each frame. It renders the entire stroke up front, hides it with CSS dash properties, and gradually exposes it.

The first property you need is `stroke-dasharray`, which defines alternating lengths of solid stroke and empty gap:

```
stroke-dasharray: 10, 5;   /* 10px dash + 5px gap, repeating */
stroke-dasharray: 20;      /* 20px dash + 20px gap (single value = equal gap) */
stroke-dasharray: 500;     /* 500px dash + 500px gap */
```

If you set `stroke-dasharray` to the exact total length of the path, you get a single solid dash that covers the entire shape, followed by an equal-length gap that starts right after the path ends. Visually, it looks like a normal solid line.

The second property, `stroke-dashoffset`, shifts where that dash pattern begins:

```
stroke-dashoffset: 0;    /* Pattern starts at beginning → stroke fully visible */
stroke-dashoffset: 500;  /* Pattern pushed forward 500px → solid portion pushed out of view → completely invisible! */
```

When you read the path's length in JavaScript and set both `stroke-dasharray` and `stroke-dashoffset` to that value, the stroke disappears completely. Animating `stroke-dashoffset` from that length down to `0` slides the solid dash back into view, which reads as the line drawing itself from start to finish:

```javascript
// Get the true path length (this is the foundation of the entire animation)
const path = document.querySelector('#my-line');
const length = path.getTotalLength();  // returns e.g. 847.3

// Set initial state: the entire line is "hidden"
path.style.strokeDasharray = length;
path.style.strokeDashoffset = length;
path.style.transition = 'stroke-dashoffset 2s ease-in-out';

// Trigger the animation: offset goes to zero → line appears to "draw"
requestAnimationFrame(() => {
  path.style.strokeDashoffset = 0;
});
```

It only takes a few lines of native code and no external libraries. Because `stroke-dashoffset` is a CSS property, you can drive it with `@keyframes`, `transition`, `requestAnimationFrame`, or even declarative SMIL `<animate>` tags.

### Why You Need getTotalLength()

It is tempting to guess a path's length and plug in a round number like `stroke-dasharray: 800`, but rough estimates cause two visible bugs. If the value is too short, the animation stops before the stroke reaches its endpoint and leaves a stub missing. If it is too long, a residual gap keeps shifting after the line finishes, which can make the end flicker.

`getTotalLength()` returns the exact arc length of the path in the SVG coordinate system, including Bézier curves. CSS cannot compute the arc length of an arbitrary SVG path on its own, so JavaScript is the reliable way to get it.

If the SVG scales responsively with the viewport, the rendered path length changes with it. Recalculate on `resize`:

```javascript
window.addEventListener('resize', () => {
  const newLength = path.getTotalLength();
  path.style.strokeDasharray = newLength;
  path.style.strokeDashoffset = newLength;
});
```

![Data visualization charts built with SVG line animations](/content/images/svg-advanced-animation-2.jpg)
*Growing chart lines and animated bars commonly rely on coordinated `stroke-dasharray` and `stroke-dashoffset` values.*

## Choosing Between CSS, JavaScript, and SMIL

### Pure CSS @keyframes: Simple but Fixed

When a path has a fixed size (for example, a logo rendered at one known dimension), you can hardcode the length in CSS:

```css
.logo-path {
  fill: none;
  stroke: #3b82f6;
  stroke-width: 2;
  stroke-linecap: round;        /* rounded endpoints */
  stroke-linejoin: round;       /* smooth corners */
  stroke-dasharray: 847;        /* path length (known in advance) */
  stroke-dashoffset: 847;
  animation: draw-line 2s ease-in-out forwards;
}

@keyframes draw-line {
  to { stroke-dashoffset: 0; }
}
```

Keep `forwards` on the animation. Without it, `stroke-dashoffset` snaps back to its starting value when the animation ends and the stroke vanishes.

Pure CSS has zero JavaScript overhead and lets the browser optimize the `stroke-dashoffset` transition. The tradeoff is flexibility: because the length is hardcoded, it breaks if the SVG needs to scale.

### JavaScript Triggering: Best Fit for Production

The JavaScript approach is usually the safest default in production. You get dynamic path lengths, full control over when the animation starts (on load, on scroll, or on click), and straightforward sequencing across multiple paths.

A common use case is staggering letters so they appear to be written one after another:

```javascript
const paths = document.querySelectorAll('.handwriting-path');
paths.forEach((path, index) => {
  const length = path.getTotalLength();
  path.style.strokeDasharray = length;
  path.style.strokeDashoffset = length;
  path.style.transition = `stroke-dashoffset 0.6s ${index * 0.15}s ease-out`;
  // Each path delayed by index × 0.15s → letters appear sequentially
});

// Once all paths are ready, fire them together
requestAnimationFrame(() => {
  paths.forEach(p => p.style.strokeDashoffset = '0');
});
```

That pattern handles the multi-stroke reveals you often see in brand hero sections.

### SMIL `<animate>`: Self-Contained but Deprecated

SMIL (Synchronized Multimedia Integration Language) lets you embed declarative animation markup directly inside an SVG file:

```html
<path d="M10,80 Q95,10 180,80" fill="none" stroke="#333" stroke-width="3"
      stroke-dasharray="200" stroke-dashoffset="200">
  <animate attributeName="stroke-dashoffset"
           from="200" to="0"
           dur="1.5s"
           fill="freeze"
           begin="0s" />
</path>
```

Because it needs no external CSS or JavaScript, a SMIL animation stays self-contained even inside an `<img>` tag, a CSS background image, or an HTML email.

The problem is browser support. Chrome removed SMIL support in 2025. Safari and Firefox still support it, though long-term support is uncertain. Unless you are targeting a controlled environment like an animated email logo, avoid SMIL in new projects.

![](https://i.giphy.com/media/3o7TKzZUoKk4Sdkc1q.gif)
*When a SMIL animation refuses to run in Chrome, it is usually time to switch to CSS or JavaScript.*

## Practical Stroke Animation Patterns

Once the basic mechanic clicks, you can combine it into a few common UI patterns.

### Loading Progress Ring

For a circular progress indicator that fills from 0% to 100%, set `stroke-dasharray` to the circle's circumference and animate `stroke-dashoffset`:

```css
.progress-ring {
  fill: none;
  stroke: #3b82f6;
  stroke-width: 6;
  stroke-linecap: round;
  /* Circumference = 2πr = 2 × 3.14159 × 45 ≈ 282.7 */
  stroke-dasharray: 282.7;
  /* Initial offset 282.7 → progress 0%; offset 0 → progress 100% */
  stroke-dashoffset: 282.7;
  transition: stroke-dashoffset 0.3s ease;
}
```

Then update `stroke-dashoffset` dynamically from the current percentage:

```javascript
function setProgress(percent) {
  const circumference = 2 * Math.PI * 45;  // circle circumference
  const offset = circumference - (percent / 100) * circumference;
  ring.style.strokeDashoffset = offset;
  // percent=0   → offset=circumference → completely empty
  // percent=100 → offset=0              → full ring
}

setProgress(75);  // ring fills to 75%
```

Your `stroke-linecap` choice sets the tone: `round` fits softer modern UIs, while `butt` gives crisp flat ends for dashboards.

### Marching Ants (Animated Dashed Border)

The marching ants effect from image crop tools uses short dashes with a looping `stroke-dashoffset`:

```css
@keyframes marching-ants {
  to { stroke-dashoffset: -20; }  /* negative value → "flows forward" */
}

.marching-border {
  stroke-dasharray: 10, 5;  /* 10px dash + 5px gap */
  animation: marching-ants 0.5s linear infinite;
}
```

Change `-20` to `20` to reverse the direction. It works well for selection boxes, crop frames, and highlighted map boundaries.

### Handwritten Signature Animation

For a signature reveal, outline each letter into individual SVG paths and stagger them in writing order:

1. Convert text to outline paths in Illustrator or Figma (Outline Stroke).
2. Export as SVG with each letter or stroke as its own `<path>`.
3. Order the paths by writing sequence and compute each path's length.
4. Chain the transitions in JavaScript so each stroke follows the previous one.

Static SVGs handle variable stroke width with filled path shapes, whereas animated strokes only expose `stroke-width`. You can layer a `stroke-width` keyframe alongside `stroke-dashoffset` to mimic pen pressure:

```css
@keyframes write-with-pressure {
  0%   { stroke-dashoffset: var(--len); stroke-width: 1; }
  30%  { stroke-width: 3; }
  70%  { stroke-width: 3; }
  100% { stroke-dashoffset: 0; stroke-width: 1; }
}
```

That small width shift makes a linear reveal feel noticeably more natural.

## Path Morphing: Interpolating Between Shapes

While stroke animation controls visibility along a line, path morphing transforms one shape into another: a circle into a square, a triangle into an arrow, or one letter into the next.

Under the hood, you are animating the `d` attribute of a `<path>` element. The `d` attribute holds drawing commands (`M` to move, `L` for lines, `C` for cubic Béziers, `Q` for quadratic Béziers). When the start and end shapes share the exact same command structure and point count, the browser can interpolate smoothly between the two strings.

### Animating the d Attribute in CSS

For years, `d` could not be animated in CSS; browsers only transitioned presentation attributes like `fill`, `stroke`, and `opacity`. Starting in 2024, major browsers progressively added support for CSS `d` animation:

```css
.morph-shape {
  /* Circle → square → circle */
  animation: morph 3s ease-in-out infinite alternate;
}

@keyframes morph {
  0% {
    d: path("M50,10 A40,40 0 1,1 49.9,10 Z");  /* approximate circle */
  }
  100% {
    d: path("M15,15 L85,15 L85,85 L15,85 Z");   /* square */
  }
}
```

**Important requirement:** Both paths must have the exact same number and types of commands. If one has 4 points and the other has 8, the browser will not throw an error, but the intermediate frames will twist unpredictably. Mismatched command counts are the most frequent bug in path morphing.

### Matching Point Counts

Say you want to morph a triangle (3 vertices) into an arrow (7 vertices). A direct morph fails because the structures do not match. The fix is to add extra overlapping points to the simpler shape so the visual geometry stays identical while the command count lines up:

```
Triangle (visually 3 points, actually 8 to match the arrow):
M50,80 L85,20 L15,20 L15,20 L15,20 L15,20 L15,20 Z

Arrow (8 points):
M15,40 L50,15 L85,40 L70,40 L70,70 L30,70 L30,40 Z
```

Once both paths share the same command count, interpolation runs cleanly. In the SVGDO editor, you can inspect and adjust the `d` attribute directly in code view.

## Scroll-Driven SVG Animation

Scroll-driven SVG animations tie scroll progress directly to animation progress: each pixel scrolled advances the timeline.

### Using IntersectionObserver for Scroll Progress

`IntersectionObserver` is usually used as a boolean trigger when an element enters the viewport. By inspecting `intersectionRatio` (how much of the element is currently visible), you can map scroll position onto `stroke-dashoffset`:

```javascript
const svgIllustration = document.querySelector('#animated-illustration');
const paths = svgIllustration.querySelectorAll('.draw-on-scroll');

// Initialize stroke animation parameters for all paths
paths.forEach(path => {
  const len = path.getTotalLength();
  path.style.strokeDasharray = len;
  path.style.strokeDashoffset = len;
});

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    // entry.intersectionRatio: 0 (fully hidden) → 1 (fully visible)
    const progress = Math.min(1, Math.max(0, entry.intersectionRatio));

    paths.forEach(path => {
      const len = parseFloat(path.style.strokeDasharray);
      // Reverse-calculate dashoffset from scroll progress
      path.style.strokeDashoffset = len * (1 - progress);
    });
  });
}, {
  threshold: Array.from({ length: 101 }, (_, i) => i / 100)
  // Fire callback every 1% change → animation follows scroll smoothly
});

observer.observe(svgIllustration);
```

Scrolling down draws the SVG in sync with the viewport; scrolling up pulls the lines back. It fits product landing pages, data stories, and annual reports where visuals unfold alongside copy.

### Avoiding Layout Thrashing

Do not call `getTotalLength()` inside an `IntersectionObserver` callback that fires at 101 threshold breakpoints. Compute every path length once during setup, cache it in a `Map`, and limit the observer callback to simple arithmetic (`length * (1 - progress)`). That keeps scroll updates free of DOM measurement calls.

## Keeping Animations Smooth

### Rule One: Prefer Composite-Only Properties

Each browser frame moves through five stages: JavaScript, Style, Layout, Paint, and Composite.

- `transform` and `opacity` only trigger Composite, so the GPU compositor handles them off the main thread without Layout or Paint.
- `stroke-dashoffset` triggers Paint, though not Layout.
- Layout properties such as `width`, `height`, `top`, and `left` force all five stages every frame, which quickly drags frame rates down.

Use `stroke-dashoffset` for line reveals, use `transform: translate() scale()` for movement and scaling, and avoid animating layout properties.

### Rule Two: Cap Simultaneous Animations

Fifty CSS animations running at once can look fine on a desktop machine and stutter badly on lower-end phones. A practical ceiling is around 30 simultaneous animations, depending on complexity and hardware.

Keep animations running only while they are inside the viewport. Use `IntersectionObserver` to add animation classes when elements enter view and pause or remove them off-screen.

### Rule Three: Scope will-change Tightly

`will-change: stroke-dashoffset` signals the browser to prepare optimization layers ahead of time. Because each layer consumes extra GPU memory, applying `will-change` globally backfires and slows rendering down.

Add it right before an animation begins and clear it once the animation finishes:

```css
.animate-in {
  will-change: stroke-dashoffset;
  animation: draw-line 2s ease-out forwards;
}

.animate-done {
  will-change: auto;  /* free GPU resources */
}
```

### Rule Four: Respect prefers-reduced-motion

Users with vestibular disorders or motion sensitivity enable the operating system's Reduce Motion preference. Honor it in CSS:

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

Compressing durations to `0.01ms` instead of using `animation: none` preserves the final visual state (like a completed progress ring) without playing the motion.

One caveat: `@media (prefers-reduced-motion)` only matches when the SVG is inlined in the HTML document. If you embed an animated SVG through `<img src="animated-logo.svg">`, its internal media queries are sandboxed and cannot read the host page's user preferences. Inline critical animated SVGs so accessibility preferences apply.

## Choosing the Right Animation Tool

| Scenario | Recommended Approach | Rationale |
|------|------|------|
| Icon hover micro-interactions | CSS transition | Zero code weight, GPU-accelerated, sub-200ms |
| Logo reveal stroke animation | JS + stroke-dashoffset | Flexible timing control, responsive path lengths |
| Scroll-narrative SVG motion | IntersectionObserver + JS | Scroll progress precisely coupled to animation progress |
| Complex multi-path timelines | WAAPI or GSAP | CSS @keyframes struggles with complex sequencing |
| Animated SVG in email | SMIL `<animate>` | Self-contained, no external CSS/JS needed |
| Designer-authored complex animation | Lottie | Direct After Effects export, no hand-coding |
| Page background decorative animation | CSS @keyframes | Simple, GPU-accelerated, stays off the main thread |
| Data visualization dynamic charts | JS + requestAnimationFrame | Precise frame-level control and data binding |

Most production projects mix 2-3 of these: CSS for micro-interactions, JavaScript for stroke drawing, and GSAP or WAAPI when sequencing gets complicated.

## Testing Workflows in SVGDO

You can prototype both techniques quickly in the SVGDO editor (svgdo.com). Import an SVG from Figma or Illustrator, or paste raw path markup, then open Split View to keep the live canvas next to the code. Any edits to `stroke-dasharray` and `stroke-dashoffset` show up immediately.

For stroke animation:
1. Select the `<path>` elements you want to animate with `querySelectorAll`.
2. Run `getTotalLength()` in the browser console to measure each path.
3. Set those values on each element's `stroke-dasharray` and `stroke-dashoffset`.
4. Add your CSS `@keyframes` or `transition`.
5. Switch to preview mode and verify the timing.

For path morphing, SVGDO's syntax highlighting makes it easier to compare two `d` strings side by side and verify that their command counts match.

![Live SVG animation debugging in split view](/content/images/svg-advanced-animation-3.jpg)
*Editing `stroke-dashoffset` values next to a live preview makes it fast to dial in timing and verify path structure.*

Reading the theory takes a few minutes; testing it on a real Bézier path in SVGDO is where the timing and structure details click.

---

### Related Guides

- [SVG Animation Guide: CSS Transforms & Stroke Drawing](/resources/svg-animation)
- [Interactive SVG with JavaScript](/resources/svg-js-interaction)
