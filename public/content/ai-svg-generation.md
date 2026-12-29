# Generating and Editing Clean SVGs with AI and a Local Editor

Whenever I'm building a frontend page or writing a technical post, diagrams are the part that slows me down the most.

Say I need a simple architecture diagram, a workflow chart, or a lightweight background graphic. Stock sites rarely have anything that matches the content, and licensing gets annoying. Opening Illustrator or Sketch for three boxes and two arrows feels disproportionate. Figma is great for UI work, sure, but its raw SVG exports are usually cluttered with redundant `<g>` wrappers, awkward transforms, and unnecessary path data. Pasting that straight into a webpage hurts readability and bloats the markup.

Writing SVGs completely by hand works fine for a `<rect>` or a `<circle>`. Once I need smooth bezier arrows, layered gradients, or clean drop shadows, doing the math mentally stops being fun.

Modern LLMs with decent coding and spatial reasoning (like Claude and DeepSeek) changed how I handle this. The workflow that actually holds up is straightforward: have the model generate the initial SVG skeleton, then paste it into SVGDO for fast, live visual tweaking.

## Why SVG Beats Diffusion Images for Technical Diagrams

Most people hear "AI graphics" and think of Midjourney, DALL-E, or Stable Diffusion. Those tools produce rich raster images, which are great for editorial art, but they fall short when you want crisp technical visuals on the web:

- **File size**: A high-resolution PNG or JPG diagram easily hits hundreds of kilobytes or several megabytes. Put ten of those in a single post and page load suffers.
- **Editability**: If Midjourney misspells a label or puts a button in blue instead of green, you cannot fix that one detail directly. You are stuck regenerating and hoping the next roll keeps everything else intact.
- **Scaling**: Bitmaps lose sharpness when resized across different viewport widths and DPR screens.

SVG solves all three problems because it is plain text markup. It scales cleanly to any resolution, and even a detailed diagram often weighs around 2KB.

Older language models understood basic tag syntax, yet they had no real sense of coordinates. Elements ended up misaligned, and labels routinely spilled outside their boxes. Current models handle `viewBox`, coordinate geometry, alignment, and basic color hierarchy much better. They are still not perfect, which is where the rest of the workflow matters.

## Writing a Structured Prompt for the Draft

Asking an LLM for an SVG with vague visual adjectives usually produces messy markup. It responds much better to concrete layout constraints, almost like a quick spec sheet.

Here is the structure I use:

1. **Role**: "You are a senior frontend data visualization expert and UI designer with 10 years of experience." This steers the model toward cleaner markup and sensible spacing.
2. **Goal**: "Please use pure SVG code to draw a [Workflow Diagram] for my article."
3. **Canvas**: "Set the viewBox to `0 0 1000 400`. Use a warm off-white or a dark gradient for the background."
4. **Hard rules**: "Strictly prohibit graphics and text from overlapping. Text must be center-aligned with ample padding. Use dashed arrows to connect the graphics."
5. **Output format**: "Directly output the `<svg>` tag code without any explanations, and do not wrap it in Markdown code blocks."

Models like Claude or DeepSeek typically return well-indented, structurally sound SVG markup in ten to twenty seconds.

## Why You Still Need a Local Editor Like SVGDO

You might wonder why you cannot just paste the AI's output straight into your repo.

In practice, it almost always needs small adjustments. LLMs do not actually see the rendered pixels; they estimate positions from tokens and probabilities. Common issues pop up right away:

- A rectangle gets `width="100"`, while the label inside runs wider than the box and clips over the border.
- Two colors look reasonable as hex codes, then feel harsh once rendered on a real screen.
- The root element gets hardcoded dimensions like `<svg width="1000" height="400">`, which prevents clean responsive scaling on mobile screens.

Going back to the chat for every tiny tweak gets frustrating fast. If you say "make the font slightly smaller in the left box," the model often rewrites the entire SVG and quietly breaks spacing on the right side.

This is where SVGDO fits in. Let the model do the tedious setup work: creating nodes, laying out groups, wiring up `feDropShadow` filters, and defining `linearGradient` stops. Then paste the result into the code pane on the left side of SVGDO and inspect the live preview on the right.

![Editing a workflow SVG diagram in the SVGDO split-pane editor](/content/images/ai-svg-generation-workflow.png)

In the workflow diagram above, the first AI draft placed the three rounded rectangles a little too close together. Rather than asking the model to regenerate the whole graphic, I watched the live preview and changed the second shape's `x` coordinate from `400` to `500`. It shifted 100 pixels to the right immediately. Having direct, instant feedback saves a lot of back-and-forth.

## Styling Print-Inspired Graphics in Pure Code

This approach works beyond standard flowcharts. Sometimes for a technical summary, I want a retro magazine or color-newspaper style card instead of another generic box diagram.

Rather than paying for a stock template that still looks unrelated to the article, I adjust the prompt:

> "Use SVG to draw a magazine-style feature introduction card. The top should have large, bold Serif text reading 'THE DAILY OBSERVER'. The main body should have three high-contrast rectangular blocks of different colors (like bright yellow, light blue, pink), and the borders should be thick, dark solid lines to simulate a print texture."

After pasting the output into SVGDO, I noticed the generated yellow (`#eab308`) felt slightly muted. I swapped it for a brighter yellow (`#fef08a`) and bumped the border `stroke-width` from `1` to `3`. Tweaking palette and stroke weights live feels fast and predictable.

![Previewing typography, colors, and borders in SVGDO](/content/images/ai-svg-generation-newspaper-style.png)

The whole card above, with its grid lines, drop shadows, and crisp serif typography, is plain text markup under 2KB. If you inspect the asset in DevTools, you can see how lightweight it is.

## Rebuilding Layouts from Reference Screenshots

Another useful trick is reverse-engineering a layout structure you want to adapt.

When you spot a dark-mode architecture diagram on Twitter (X) or an engineering blog with a layout you like, take a screenshot and pass it to a vision-capable model (such as Claude 3.5 Sonnet) with a short prompt:

> "Analyze the typography layout and color logic of this image, and replicate the structure 1:1 using native SVG code."

The model breaks down the geometric layout, arrows, and colors, and outputs a matching SVG skeleton.

Next, paste that code into SVGDO. Use `Ctrl+F` in the editor to replace the original labels with your own copy, and remove any `<path>` elements for icons you do not need. In under 3 minutes, you go from a static screenshot reference to a clean, editable vector graphic tailored to your own post. That is far quicker than cleaning up raster text in Photoshop.

## Putting This Workflow Into Practice

AI works well as a fast first-draft generator for SVG markup, while a local editor gives you reliable control over the final pixels. You do not need to memorize bezier math to ship clean diagrams, and you do not have to settle for bloated exports or oversized PNGs either.

Generate a skeleton in your preferred LLM, open SVGDO, fix the spacing and colors against the live preview, and ship a file that is only a couple of kilobytes.
