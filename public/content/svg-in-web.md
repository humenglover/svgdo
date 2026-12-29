# Five Ways to Use SVG on the Web (and When to Pick Each)

In a lot of frontend codebases, SVGs get treated the same way as PNGs or JPEGs. A designer hands over an icon, someone drops it into an `<img>` tag, and everyone moves on.

Two days later, a product manager asks if the icon can turn blue on hover. That is when the catch shows up: CSS `:hover` rules cannot reach inside an `<img>` tag to change its `fill` color. So you ask the designer for a second blue export, and before long the assets folder has `icon-home-default.svg` and `icon-home-active.svg` sitting side by side.

SVG (Scalable Vector Graphics) is an XML document describing vector shapes, which means browsers can expose it as a live DOM tree or paint it as a flat image depending on how you embed it. Here are the five standard ways to include SVG in a web page, along with the tradeoffs that actually matter in day-to-day projects.

---

## 1. Inline SVG for Interactive UI Components

Inlining means copying the `<svg>...</svg>` markup directly into your HTML or JSX.

```html
<button class="nav-btn">
  <svg viewBox="0 0 24 24" class="icon-home">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
  </svg>
  Home
</button>
```

For modern component-based frontends, this is usually the default for small UI icons.

Once the `<svg>` lives in the DOM, CSS and JavaScript can style and animate it like any other element. You can write `.icon-home:hover path { fill: #3b82f6; }` in your stylesheet and skip exporting duplicate color variants altogether. Inlining also avoids an extra HTTP request.

![Copying inline SVG markup from the split code view in SVGDO](/content/images/inline-svg-copy.png)

*SVGDO includes a side-by-side split view where clicking "Copy SVG" gives you minified inline markup ready to paste into a component.*

**The tradeoff:** large illustrations with thousands of lines of path data will bloat your HTML and slow down initial parsing. Inline SVGs also cannot be cached independently by the browser because they travel inside the HTML document.

---

## 2. The `<img>` Tag for Standalone Illustrations

When you just need to display an SVG like a regular image, use `<img>`:

```html
<img src="/assets/hero-illustration.svg" alt="Beautiful Hero Illustration" />
```

For detailed illustrations that need zero interactivity and no dynamic color changes, this is the cleanest option. The browser caches the file independently, keeps your HTML small, and lets you opt into `loading="lazy"` out of the box.

**The tradeoff:** the SVG is isolated from your page's styles and scripts. Avoid `<img>` for UI icons that need to switch colors across hover, active, or dark-mode states.

---

## 3. CSS Background Images for Decorative Graphics

For background patterns or decorative accents that carry no semantic meaning, load the SVG from CSS:

```css
.card-header {
  background-image: url('/assets/pattern.svg');
  background-repeat: repeat;
}
```

Keeping purely decorative graphics in CSS separates styling from markup and hides them from screen readers automatically.

**The tradeoff:** you still cannot target internal SVG paths with CSS to recolor them. If you need dynamic tinting on a CSS-driven icon, you can pair `mask-image` with `background-color`, though that adds a bit of extra CSS and reduces compatibility with older browsers.

---

## 4. Data URIs (Base64) for Tiny Self-Contained Assets

You have probably run into CSS that looks like this:

```css
.icon {
  background: url('data:image/svg+xml;base64,PHN2ZyB4bWxucz...');
}
```

Base64-encoding an SVG directly into a stylesheet was a common HTTP/1.1 workaround to cut down on network requests.

With HTTP/2 multiplexing, that tradeoff rarely pays off. Base64 expands the payload by roughly 33%, inflates your CSS bundle, and can delay rendering while the stylesheet downloads and parses.

**When it still makes sense:** very small assets (for example, a loading spinner under 1KB) bundled inside a component library where you cannot rely on external file paths. Outside of that narrow case, prefer a normal asset URL or inline markup.

---

## 5. SVG Sprites for Large Icon Libraries

Suppose your app has 100 icons. You want CSS color control like inline SVG, but you do not want to duplicate verbose path markup all over your HTML.

An SVG sprite paired with `<use>` solves both problems. Put each icon definition inside a `<defs>` block in a single `icons.svg` file with a unique `id`, then reference the icon you need:

```html
<!-- In your business code, you only need this minimalist reference -->
<svg class="icon">
  <use href="/assets/icons.svg#icon-user"></use>
</svg>
```

![Organizing reusable icons into a single SVG sprite](/content/images/icon-library-sprite.png)

*Consolidating icons in SVGDO's icon library into a sprite lets you reference them anywhere while keeping browser caching intact.*

The browser downloads `icons.svg` once and caches it. Everywhere you reference `#id`, your HTML stays compact while CSS can still style `fill` and `stroke` on the instance. Many production UI libraries use this pattern under the hood, typically generating the sprite automatically with a Webpack or Vite plugin during the build.

---

## Choosing the Right Approach

- **Interactive UI icons (navbars, buttons):** use inline SVG or an SVG sprite with `<use>` so you can control `fill` and `stroke` in CSS without shipping duplicate files.
- **Article illustrations and hero banners:** use `<img>` for independent caching and `loading="lazy"` support without bloating your HTML.
- **Background patterns and pure decoration:** put them in CSS `background-image` to keep your DOM clean and skip unnecessary markup for screen readers.
- **Base64 data URIs:** skip them unless you have a tiny icon (under 1KB) inside a self-contained component that cannot reference external files.

Treating SVG as a flexible format rather than a drop-in replacement for PNG saves a lot of redundant exports and keeps both your markup and network payloads lean.

---

### Related Guides

- [SVG Basics Guide](/resources/svg-basics)
- [SVG Optimization and Minification Guide](/resources/svg-optimization)
