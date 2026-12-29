# How to Convert SVG to PNG Without Blurry Edges or Lost Transparency

If you are still deciding whether a given asset should ship as SVG or PNG, start with [SVG vs PNG: Technical Comparison and Use Cases](/resources/svg-vs-png). This guide covers the rest of the job: turning an existing SVG into a sharp PNG without blurry edges, clipped strokes, missing fonts, or an unexpected solid background.

![SVG to PNG conversion workflow](/content/images/convert-svg-png-meme.jpg)
*Canvas rasterization gives you predictable, pixel-accurate PNGs instead of whatever your OS screenshot tool happens to capture.*

---

## Why Screenshots and Quick Exports Go Wrong

Screenshotting an SVG in a browser or design tool sounds fast, but it introduces three immediate problems:

1. **Baked-in background pixels**: Screenshots flatten alpha transparency into whatever light or dark canvas sits behind the graphic.
2. **Display scaling artifacts**: Fractional OS scaling (125%, 150%) triggers sub-pixel resampling that softens 1px strokes.
3. **Inconsistent margins**: Dragging a selection box by hand breaks optical centering across a set of icons.

![Upscaled 1x PNG compared with direct vector rasterization](/content/images/png-zoom-meme.jpg)
*Enlarging a small 1x PNG blurs the edges. Rasterizing directly from the SVG at 2x, 4x, or 8x keeps every line sharp.*

---

## Step 1: Check `viewBox` and Explicit Dimensions

Before rasterizing an SVG to PNG, look at the root `<svg>` element. Two attributes do most of the work here:

- **`viewBox="minX minY width height"`**: Sets the logical coordinate space. If it is missing or padded with huge empty margins, SVGDO's Auto-Fit Canvas tool can compute a tight bounding box for you.
- **Explicit `width` and `height`**: Some browsers will not draw an `<img>` backed by an SVG Blob onto an HTML5 `<canvas>` if the root element omits numeric `width` and `height` attributes. Keep those pixel dimensions matched to the `viewBox` aspect ratio.

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <circle cx="32" cy="32" r="28" fill="#f97316" />
</svg>
```

---

## Step 2: Pick the Right Scale Multiplier (1x, 2x, 4x, 8x)

Because browsers recalculate SVG path math before drawing pixels, scaling up at export time costs zero sharpness. Match the multiplier to where the PNG will actually live:

| Target Platform | Recommended Scale | Example Output (from 64×64 SVG) |
| --- | --- | --- |
| Standard Web / Legacy Email | **1x** | 64 × 64 px |
| Retina Web / macOS / iOS `@2x` | **2x** | 128 × 128 px |
| High-DPI Mobile `@3x` / Social Cards | **4x** | 256 × 256 px |
| Print, Pitch Decks, App Store Badges | **8x** | 512 × 512 px |

### Avoiding Sub-Pixel Blur

Export at whole-integer widths and heights whenever you can (`512 × 512` rather than `511.4 × 511.4`). Integer dimensions help straight vector strokes land squarely on the physical pixel grid.

---

## Step 3: Decide Between Transparency and a Solid Background

PNG supports a full 8-bit alpha channel (256 levels of opacity), which handles soft drop shadows and anti-aliased curves cleanly.

- **Transparent background**: Good for app icons, slide overlays, and UI assets that sit on top of different surfaces. Check that there is no hidden `<rect width="100%" height="100%" fill="#fff" />` layer sitting behind the artwork.
- **Solid white or custom background**: Useful when targeting platforms that strip alpha channels or turn transparent areas black, such as older email clients or JPEG fallback pipelines.

---

## Step 4: Fix Fonts, External CSS, and `currentColor`

When a browser loads an SVG as a standalone image for Canvas rasterization, it isolates the file. External stylesheets, web fonts, and inherited page colors are all blocked.

1. **Replace `currentColor`**: Icons copied from popular libraries frequently use `fill="currentColor"` or `stroke="currentColor"`. Inside an isolated image, `currentColor` falls back to solid black. Swap it for an explicit hex value first (SVGDO's Global Palette handles this quickly).
2. **Inline styles**: Move external CSS rules into presentation attributes (`fill`, `stroke`, `stroke-width`) or an embedded `<style>` tag inside the `<svg>`.
3. **Convert text to paths**: If the graphic relies on a custom font inside `<text>` elements, outline the text in your design tool so the rendered PNG looks the same on every machine.

---

## Step 5: Export Locally in the Browser with SVGDO

SVGDO runs every step client-side in your browser using native Canvas rasterization. Files never leave your machine, and exports come out clean without compression watermarks.

![SVGDO export panel for local PNG conversion](/content/images/svg-to-png-panel.webp)
*Choose PNG, WebP, or JPEG output, background fill, and exact 1x-8x pixel dimensions right in the Export panel.*

1. Upload your `.svg` file, paste raw XML, or pick a vector from the built-in icon library.
2. Adjust colors, trim extra whitespace with Auto-Fit Canvas, or strip unnecessary metadata in the Optimize tab.
3. Open the Export tab, select PNG, choose Transparent (or enter a custom hex background), pick 2x, 4x, or 8x (or type exact pixel dimensions), and click Export PNG.

---

## Troubleshooting Common Export Issues

- **Cropped edges or cut-off strokes**: A stroke centered on the edge of the `viewBox` extends half its `stroke-width` outside the boundary. Expand the `viewBox` padding by half the stroke width, or run Auto-Fit.
- **Blank transparent output**: Confirm that the root `<svg>` declares `xmlns="http://www.w3.org/2000/svg"` and has non-zero `width` and `height` values.
- **Unexpected black shapes**: Look for `currentColor` attributes or CSS custom properties (`var(--icon-color)`) that cannot resolve outside your app's DOM.

---

### Further Reading

- Still weighing vector vs raster? Read [SVG vs PNG: Technical Comparison and Use Cases](/resources/svg-vs-png).
- Cut down SVG file sizes before shipping or archiving with the [SVG Optimization Guide](/resources/svg-optimization).
- Explore the rest of the workspace in the [SVGDO Editor Guide](/resources/svg-editor-guide).
