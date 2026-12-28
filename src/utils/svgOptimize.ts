import { parse, xml } from './svgDom'

// Only shorten geometry numbers. IDs can be referenced by paint servers, masks, <use> or CSS.
const geometry = new Set([
  'd',
  'points',
  'x',
  'y',
  'x1',
  'x2',
  'y1',
  'y2',
  'cx',
  'cy',
  'width',
  'height',
  'rx',
  'ry',
  'r',
  'transform',
  'stroke-width',
])
const compactPath = (d: string) =>
  d
    .replace(/\s+/g, ' ')
    .replace(/(\d)\s*-/g, '$1-')
    .replace(/\s*,\s*/g, ',')
    .replace(/([a-z])\s*/gi, '$1')
    .replace(/\s+([a-z])/gi, '$1')
    .trim()

export function optimizeSVG(code: string, mode: 'safe' | 'aggressive'): string {
  try {
    const root = parse(code)
    const aggressive = mode === 'aggressive'
    for (const el of [root, ...Array.from(root.querySelectorAll('*'))]) {
      if (el.closest('text,tspan,textPath,style,title,desc,metadata,[xml\\:space="preserve"]')) continue
      for (const n of Array.from(el.childNodes)) {
        if (n.nodeType === Node.COMMENT_NODE || (n.nodeType === Node.TEXT_NODE && !n.textContent?.trim()))
          n.remove()
      }
      if (aggressive) {
        for (const a of Array.from(el.attributes)) {
          if (geometry.has(a.name)) a.value = a.value.replace(/\.\d{4,}(?![\deE])/g, (m) => m.slice(0, 4))
        }
        if (el.localName === 'g' && !el.hasAttributes() && !el.childNodes.length) el.remove()
      }
      const path = el.getAttribute('d')
      if (path) el.setAttribute('d', compactPath(path))
    }
    return xml(root)
  } catch {
    return code
  }
}
