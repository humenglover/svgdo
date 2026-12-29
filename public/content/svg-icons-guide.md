# A Practical Guide to Engineering-Ready SVG Icons

If you have ever inherited a long-running frontend codebase, you have probably opened its icons folder and found a bit of everything. Some files use a `24x24` canvas and others are `200x200`. Half use `1px` strokes and the rest use `1.5px`. Colors are hardcoded to `#333` in `fill`, or buried inside eight nested `<g>` elements. Everything looks fine until someone asks for dark mode and suddenly you are rewriting twenty files by hand.

Good icon sets work reliably in code as well as in Figma. You do not need to be a type designer to get that right. Most of the work comes down to a handful of consistent technical rules for grids, strokes, color, and cleanup.

## 1. Start with a Fixed Pixel Grid

Dragging out an arbitrary frame in Figma and sketching inside it causes scaling headaches later. UI icons should live on a single, consistent pixel grid. The most common baseline across web and product teams is a `24x24` `viewBox`. Whether an icon is thin like a needle or wide like an elephant, the root element stays the same:

```html
<svg viewBox="0 0 24 24" width="24" height="24">
```

### Keylines and Padding

Leave at least `2px` of padding around the edges of a `24x24` frame, keeping the main drawing area to `20x20`.

The extra room lets you handle optical balance. Put a rounded rectangle and a circle side by side at the exact same pixel dimensions, and the circle will look smaller to the eye. That `2px` margin gives you room to nudge the circle up to `22x22` so the two shapes carry the same visual weight.

![Checking the viewBox and SVG markup in SVGDO Split View](/content/images/icon-split-view.png)

*In SVGDO Split View, the first thing worth checking is whether `viewBox` is set to `0 0 24 24`. Catching mismatched coordinates early saves rework later.*

## 2. Keep Stroke Widths and Joins Consistent

For outlined icon sets, stroke width should stay identical across every icon.

On a `24x24` grid, a `2px` stroke is the standard choice used by Apple, Google, and Microsoft. A `1px` stroke tends to look faint on non-Retina displays, while `1.5px` can trigger sub-pixel blurring on lower-resolution screens.

```html
<path d="..." stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
```

Rounded caps (`stroke-linecap="round"`) and rounded joins (`stroke-linejoin="round"`) help soften aliasing at small sizes and make line icons feel cleaner across displays.

Whatever width you choose, stick to it. Putting a `1.5px` search icon next to a `2px` home icon immediately breaks visual consistency across a toolbar or sidebar.

## 3. Use `currentColor` for Icon Color

Hardcoded colors are one of the most common friction points between design exports and frontend code. Design tools routinely bake `#000000` or arbitrary hex values straight into `<path>` and `<svg>` attributes.

Once a color is hardcoded inside the markup, hover states and dark mode become awkward. Developers often end up reaching for CSS `filter` hacks just to recolor an icon on the fly.

Replace the primary color with `currentColor` instead:

```html
<!-- WRONG -->
<svg fill="none" stroke="#333333">

<!-- RIGHT -->
<svg fill="none" stroke="currentColor">
```

With `currentColor`, the SVG inherits the `color` property from its parent element just like text. Set `color: red;` on a wrapper and the icon turns red. Switch your page text to white in dark mode and the icon follows automatically, with no extra rules or runtime cost.

## 4. Clean Up Exports in a Visual Workflow

You cannot always expect every contributor or design handoff to produce spotless SVG markup. Having a quick way to inspect, strip, and verify files before committing them makes life much easier.

In SVGDO, you can handle that cleanup in one place instead of bouncing between your editor and a browser. Here is a local recording of the workflow:

![Importing, cleaning, and exporting an SVG icon in SVGDO](/content/images/icon-workflow-demo.webp)

You can pull standard icons straight from the library or drop in existing source files. Switch to Split View from the left panel to compare the rendered icon against its markup as you remove extra `<g>` wrappers, unused `<defs>`, and hardcoded color attributes. When the output looks right, export it directly.

## Pre-Commit Icon Checklist

Before dropping a new batch of SVG icons into your repository, run through these four checks:

1. **Consistent Dimensions:** Every icon uses `viewBox="0 0 24 24"`.
2. **Uniform Stroke:** Every outlined icon shares the same stroke width (`2px`, or whichever standard your system defines).
3. **Color Inheritance:** Hardcoded primary colors are replaced with `currentColor`.
4. **Clean Markup:** Redundant `<g>` groups, unused `<defs>`, and leftover editor metadata are stripped out.

Clearing those four checks puts your icon set ahead of roughly 80% of production codebases when it comes to maintainability. The rules are small, but they keep a growing design system predictable over time.
