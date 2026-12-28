import { getSVGDimensions, sanitizeSVG } from './svgSecurity'

const NS = 'http://www.w3.org/2000/svg'
const tags = 'path,rect,circle,ellipse,polygon,polyline,line,g,use,text,image'
export const round = (n: number) => Number(n.toFixed(4))
export const xml = (node: Element) => new XMLSerializer().serializeToString(node)
export const sizeLabel = (code: string) => {
  const n = new Blob([code]).size
  return n < 1024 ? n + ' B' : (n / 1024).toFixed(1) + ' KB'
}

export function parse(code: string) {
  const doc = new DOMParser().parseFromString(code, 'image/svg+xml')
  if (doc.querySelector('parsererror') || doc.documentElement.localName !== 'svg') throw Error('SVG')
  return doc.documentElement as unknown as SVGSVGElement
}

// Validate before HTML-based sanitization so malformed XML never replaces the last good drawing.
export function readSvg(code: string) {
  const raw = parse(code)
  if (!raw.hasAttribute('xmlns')) raw.setAttribute('xmlns', NS)
  const root = parse(sanitizeSVG(xml(raw)))
  if (root.namespaceURI !== NS) throw Error('SVG')
  root.querySelectorAll('a').forEach((a) => a.replaceWith(...Array.from(a.childNodes)))
  for (const el of [root, ...Array.from(root.querySelectorAll('*'))]) {
    for (const attr of Array.from(el.attributes)) {
      if (attr.localName === 'href' && !/^(#|data:image\/(png|jpeg|webp|gif);base64,)/i.test(attr.value))
        el.removeAttributeNode(attr)
    }
  }
  return xml(root)
}

export function nodes(root: Element) {
  return Array.from(root.querySelectorAll<SVGGraphicsElement>(tags)).filter(
    (el) => !el.closest('defs,mask,clipPath,symbol,pattern,marker,filter'),
  )
}
export function bounds(root: SVGSVGElement) {
  const { width, height } = getSVGDimensions(root)
  const values = root
    .getAttribute('viewBox')
    ?.trim()
    .split(/[\s,]+/)
    .map(Number)
  const [x, y, w, h] =
    values && values.length === 4 && values.every(Number.isFinite) && values[2] > 0 && values[3] > 0
      ? values
      : [0, 0, width, height]
  return { x, y, w, h, width, height, cx: x + w / 2, cy: y + h / 2, unit: Math.min(w, h) }
}
export function attr(el: SVGElement, key: string, value: string | number) {
  el.style.removeProperty(key)
  if (value === '') el.removeAttribute(key)
  else el.setAttribute(key, String(value))
}
export function add(root: Element, tag: string, attrs: Record<string, string | number>, text?: string) {
  const el = root.ownerDocument.createElementNS(NS, tag) as SVGGraphicsElement
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value))
  if (text) el.textContent = text
  root.appendChild(el)
  return el
}

// Line breaks in an SVG <text> require positioned spans. Preserve inline styles
// on existing, individually positioned lines while editing their contents.
function textLines(el: SVGGraphicsElement) {
  const spans = Array.from(el.children)
  const onlySpans =
    spans.length &&
    Array.from(el.childNodes).every((n) => n.nodeType === Node.ELEMENT_NODE || !n.textContent?.trim())
  return onlySpans &&
    spans.every(
      (n, i) =>
        n.localName === 'tspan' &&
        !n.children.length &&
        (!i || (n.hasAttribute('x') && (n.hasAttribute('dy') || n.hasAttribute('y')))),
    )
    ? spans
    : []
}
export function readText(el: SVGGraphicsElement) {
  const spans = textLines(el)
  return spans.length
    ? spans.map((span) => (span.textContent === '\u200b' ? '' : span.textContent)).join('\n')
    : el.textContent || ''
}
export function writeText(el: SVGGraphicsElement, content: string) {
  const lines = content.split('\n')
  const spans = textLines(el)
  if (spans.length === lines.length) {
    spans.forEach((span, index) => {
      span.textContent = lines[index] || '\u200b'
    })
    return
  }
  if (lines.length === 1) {
    el.textContent = content
    return
  }
  const x = el.getAttribute('x') || spans[0]?.getAttribute('x') || '0'
  const offset = spans[1]?.getAttribute('dy') || '1.25em'
  el.replaceChildren()
  lines.forEach((line, index) => add(el, 'tspan', { x, dy: index ? offset : '0' }, line || '\u200b'))
}

export const shapes = [
  'M1 1H23V23H1Z',
  'M12 1a11 11 0 1 0 .01 0Z',
  'M12 1L24 22H0Z',
  'M12 0L23 12 12 24 1 12Z',
  'M12 0L15.6 7.6 24 9 18 15 19.5 23 12 19 4.5 23 6 15 0 9 8.4 7.6Z',
  'M12 22C8 18 0 13 0 8C0 1 8 0 12 6C16 0 24 1 24 8C24 13 16 18 12 22Z',
  'M6 2H18L24 12 18 22H6L0 12Z',
  'M0 9H13V3L24 12 13 21V15H0Z',
  'M2 22L22 2',
  'M12 4C17-4 23 2 20 8C28 10 24 18 19 17C21 25 13 26 12 20C8 27 0 23 4 17C-3 18-2 8 4 8C0 1 9-3 12 4Z',
]
export function shape(root: SVGSVGElement, i: number, text: string) {
  const { unit, cx, cy } = bounds(root)
  const size = round(unit * 0.25),
    r = size / 2,
    x = round(cx - r),
    y = round(cy - r)
  const fill = '#d1fc54'
  switch (i) {
    case -1:
      return add(
        root,
        'text',
        {
          x: cx,
          y: round(cy + unit * 0.036),
          fill: '#162b20',
          'text-anchor': 'middle',
          'font-family': 'Arial, Microsoft YaHei, sans-serif',
          'font-size': round(unit * 0.1),
          'font-weight': 700,
        },
        text,
      )
    case 0:
      return add(root, 'rect', { x, y, width: size, height: size, fill })
    case 1:
      return add(root, 'circle', { cx, cy, r, fill })
    case 8:
      return add(root, 'line', {
        x1: x,
        y1: y + size,
        x2: x + size,
        y2: y,
        stroke: '#123823',
        'stroke-width': round(unit * 0.01),
        'stroke-linecap': 'round',
      })
    default:
      return add(root, 'path', {
        d: shapes[i],
        fill,
        transform: `translate(${x} ${y}) scale(${round(size / 24)})`,
      })
  }
}

export function duplicate(el: SVGGraphicsElement) {
  const copy = el.cloneNode(true) as SVGGraphicsElement
  for (const node of [copy, ...Array.from(copy.querySelectorAll('[id]'))]) node.removeAttribute('id')
  const offset = round(bounds(el.ownerSVGElement!).unit * 0.035)
  copy.setAttribute('transform', `translate(${offset} ${offset}) ${el.getAttribute('transform') || ''}`)
  el.after(copy)
  return copy
}

// Compose with the existing matrix instead of losing transforms from imported groups.
export function matrixString(m: DOMMatrix) {
  return 'matrix(' + [m.a, m.b, m.c, m.d, m.e, m.f].map((v) => Number(v.toFixed(7))).join(' ') + ')'
}
export function matrixOf(el: SVGGraphicsElement) {
  const list = el.transform.baseVal
  let m = new DOMMatrix()
  for (let i = 0; i < list.numberOfItems; i++) m = m.multiply(list.getItem(i).matrix)
  return m
}
export function transform(root: SVGSVGElement, el: SVGGraphicsElement | undefined, angle: number, sx = 1, sy = 1) {
  let { cx, cy, x, y, w, h, width, height } = bounds(root)
  if (el) {
    const b = el.getBBox()
    cx = b.x + b.width / 2
    cy = b.y + b.height / 2
    return matrixString(matrixOf(el).translate(cx, cy).rotate(angle).scale(sx, sy).translate(-cx, -cy))
  }
  const matrix = new DOMMatrix().translate(cx, cy).rotate(angle).scale(sx, sy).translate(-cx, -cy)
  const elements = Array.from(root.children).filter((n) => n.matches(tags + ',svg,switch'))
  const group = add(root, 'g', { transform: matrixString(matrix) })
  group.append(...elements)
  if (Math.abs(angle) % 180 === 90) {
    root.setAttribute('viewBox', [x + (w - h) / 2, y + (h - w) / 2, h, w].join(' '))
    root.setAttribute('width', String(height))
    root.setAttribute('height', String(width))
  }
}

export function asHex(color: string) {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toLowerCase()
  if (/^#[0-9a-f]{3}$/i.test(color))
    return (
      '#' +
      Array.from(color.slice(1), (c) => c + c)
        .join('')
        .toLowerCase()
    )
  const rgb = color.match(/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/i)
  if (rgb)
    return (
      '#' +
      rgb
        .slice(1)
        .map((v) => Math.min(255, Number(v)).toString(16).padStart(2, '0'))
        .join('')
    )
  return ''
}

export function documentColors(root: SVGSVGElement, replace?: Map<string, string>) {
  const colors = new Set<string>()
  for (const el of [root, ...Array.from(root.querySelectorAll<SVGElement>('*'))]) {
    for (const key of ['fill', 'stroke', 'stop-color', 'color', 'flood-color']) {
      const style = el.style?.getPropertyValue(key)
      const hex = asHex(style || el.getAttribute(key) || '')
      if (!hex) continue
      colors.add(hex)
      const next = replace?.get(hex)
      if (next) {
        if (style) el.style.setProperty(key, next)
        else el.setAttribute(key, next)
      }
    }
  }
  return Array.from(colors)
}
export const palettes = [
  ['#103c36', '#196657', '#69a946', '#cced67', '#fffbd7'],
  ['#382242', '#bc3551', '#ff6845', '#ffad67', '#fff3cd'],
  ['#102753', '#244bb7', '#499dee', '#8bdbec', '#ebf8ff'],
  ['#301757', '#6e46ab', '#a790fb', '#ffb3d7', '#ffeffc'],
  ['#133754', '#298785', '#ff7e6a', '#ffb79a', '#fff9e3'],
  ['#151718', '#515355', '#8a8e90', '#c4c9ca', '#f6f7f8'],
]
export function recolor(root: SVGSVGElement, palette: string[]) {
  const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const map = new Map<string, string>()
  for (const hex of documentColors(root)) {
    const [r, g, b] = channels(hex)
    const level = ((0.28 * r + 0.57 * g + 0.15 * b) / 255) * (palette.length - 1)
    const i = Math.min(Math.floor(level), palette.length - 2)
    const end = channels(palette[i + 1])
    const rgb = channels(palette[i]).map((v, k) => Math.round(v + (end[k] - v) * (level - i)))
    map.set(hex, '#' + rgb.map((n) => n.toString(16).padStart(2, '0')).join(''))
  }
  documentColors(root, map)
}

// Read resolved SVG geometry so percentage sizes also work at the current viewBox.
export function outlineShape(el: SVGGraphicsElement) {
  const b = el.getBBox()
  const { x, y, width: w, height: h } = b
  switch (el.tagName) {
    case 'circle':
    case 'ellipse':
      return `M${x} ${y + h / 2}a${w / 2} ${h / 2} 0 1 0 ${w} 0a${w / 2} ${h / 2} 0 1 0 ${-w} 0Z`
    case 'rect': {
      const rect = el as SVGRectElement
      const rx = Math.min(w / 2, rect.hasAttribute('rx') ? rect.rx.baseVal.value : rect.ry.baseVal.value)
      const ry = Math.min(h / 2, rect.hasAttribute('ry') ? rect.ry.baseVal.value : rect.rx.baseVal.value)
      if (!rx || !ry) return `M${x} ${y}h${w}v${h}h${-w}Z`
      const arc = `a${rx} ${ry} 0 0 1 `
      return `M${x + rx} ${y}h${w - 2 * rx}${arc}${rx} ${ry}v${h - 2 * ry}${arc}${-rx} ${ry}h${2 * rx - w}${arc}${-rx} ${-ry}v${2 * ry - h}${arc}${rx} ${-ry}Z`
    }
    case 'line': {
      const line = el as SVGLineElement
      return `M${line.x1.baseVal.value} ${line.y1.baseVal.value}L${line.x2.baseVal.value} ${line.y2.baseVal.value}`
    }
    case 'polygon':
    case 'polyline':
      return 'M' + el.getAttribute('points') + (el.tagName === 'polygon' ? 'Z' : '')
  }
  return ''
}
export function toPath(el: SVGGraphicsElement, data: string) {
  const path = el.ownerDocument.createElementNS(NS, 'path')
  for (const a of Array.from(el.attributes)) {
    if (
      !['x', 'y', 'width', 'height', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'points'].includes(
        a.name,
      )
    )
      path.setAttribute(a.name, a.value)
  }
  path.setAttribute('d', data)
  el.replaceWith(path)
  return path
}
