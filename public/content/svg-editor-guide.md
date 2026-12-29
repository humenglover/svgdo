# SVGDO Editor Guide: Local-First SVG Editing, Compression, and Export

![SVGDO main editor interface showing the code panel and live preview canvas](/content/images/editor-hero.png)

SVGDO is a local-first SVG editor that runs entirely in your browser with zero cloud uploads.

Most of the time, working with SVGs comes down to small tasks: changing a fill color, deleting a stray border, or stripping bloat out of a file pulled from the web. A lot of online editors bury those simple jobs under ads, login walls, or server uploads that make you think twice before dropping in a private design asset.

SVGDO keeps everything on your machine. Processing happens in browser memory, and when you close the tab, the file is gone. Here is how the four main workflows fit together.

---

## Built-In Open-Source Icon Library

Instead of hunting down icon packs, downloading ZIPs, and importing files one by one, you can pull from over 3,500 open-source icons directly inside the editor.

![SVGDO icon library modal with search and category browsing](/content/images/editor-icon-library.png)

![SVGDO split-screen view with XML source on the left and rendered SVG on the right](/content/images/editor-split-view.png)

![SVGDO optimization panel showing Safe Mode and Deep Compress options](/content/images/editor-optimize-panel.png)

Open the Icon Library from the left sidebar, browse the grid, or search by keyword such as `apple`, `user`, or `settings`. Clicking an icon loads its source straight into the editor.

If you already have an asset, there are three ways to bring it in:

1. **Drag and drop** a `.svg` file directly onto the page.
2. **Upload** a local file using the file picker.
3. **Paste a public SVG URL** to fetch the markup automatically.

---

## Split-View XML Editing and Live Preview

Visual editors are great for drawing, but developers usually need to edit the markup directly. Changing a `fill` value or adding a class to a specific `<path>` for a Vue or React component takes seconds in code.

Switch to Split View from the top left to put the markup and rendered output side by side:

- The left pane is an XML code editor with syntax highlighting and automatic indentation.
- The right pane renders a live preview as you type.

Adjust a `stroke-width` or tweak a path coordinate, and the canvas updates right away. Seeing code and rendered geometry together makes small edits faster and easier to verify.

> **Dark Mode Preview:** White or light-colored icons disappear against a standard white background. Toggle the dark mode button in the top-right corner of the canvas to switch to a dark backdrop and check contrast against a dark UI.

---

## Safe Mode and Deep Compress

SVGs exported from tools like Illustrator or Figma often carry leftover baggage: unused `<defs>`, editor-specific `<metadata>`, and hidden layers nobody needs in production. That extra markup adds weight to your pages and clutters inline HTML.

Open the Optimize panel on the left and pick one of two modes:

1. **Safe Mode:** Strips comments, redundant whitespace, line breaks, and unused metadata without changing how the graphic renders. Use this when you want a smaller file with zero visual risk.
2. **Deep Compress:** Goes further by merging Bezier curves, dropping invisible elements, and cleaning out empty attributes. On a typical 10KB design export, Deep Compress can often bring the file down to around 2KB, an 80% size reduction.

After running compression, SVGDO displays the exact byte difference before and after optimization so you can see what you saved. Aggressive curve simplification can occasionally shift complex shapes; if anything looks off, click Restore Original to roll back immediately.

---

## One-Click Export to SVG or High-Res PNG

Sooner or later someone asks for a PNG version of a vector icon you just finished editing. The Export panel handles that conversion without leaving the editor:

- **Scale multipliers (1x / 2x / 4x):** Choose 4x for Retina displays or print use. The editor scales the vector geometry in memory before rasterizing it, keeping edges crisp at higher resolutions.
- **Background fill:** PNG exports default to transparency. If the image is going into a dark slide deck or a document that flattens alpha channels, fill the background with black or white in one click.

From the same workflow, you can copy the SVG code to your clipboard, download the `.svg` file, or export the rasterized PNG.

---

### Related Guides

- [Practical SVG to PNG Conversion Guide](/resources/svg-to-png-guide)
- [SVG Optimization & Minification Guide](/resources/svg-optimization)
