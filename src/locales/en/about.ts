export default {
  title: 'About SVGDO',
  subtitle: 'Draw vectors, refine paths and edit SVG source in your browser.',
  intent: {
    title: 'Start with a path',
    desc: 'Open an SVG or create a blank canvas. Drag a square anchor to move a point, or a round handle to bend the curve. Try both on the wing of the hummingbird.',
  },
  process: {
    title: 'Switch between canvas and code',
    desc: 'Split view keeps the artwork and its source in sync. The canvas keeps the last valid preview while you finish typing an XML tag.',
  },
  tech: {
    title: 'Inside the editor',
    desc: 'SVGDO uses the browser’s SVG DOM for editing and Canvas for raster exports.',
  },
  features: {
    privacy: 'Local editing',
    privacyDesc:
      'Work stays in this tab. Export an SVG before closing or refreshing to keep the editable paths and layers.',
    performance: 'Paths and layers',
    performanceDesc:
      'Lock the background and edit one layer at a time. Convert basic shapes to paths to adjust individual points.',
    design: 'Export options',
    designDesc: 'Save an SVG or export PNG, WebP or JPEG. Copy JSX and CSS data URIs for development.',
  },
  contact: {
    title: 'Contact us',
    desc: 'For a bug report, please include your device, browser and the steps that triggered the problem.',
  },
}
