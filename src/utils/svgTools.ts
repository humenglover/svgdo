export function autoFitSvgViewBox(svgCode: string, liveSvgEl: SVGSVGElement | null): string | null {
  if (!liveSvgEl) return null
  try {
    const bbox = liveSvgEl.getBBox()
    if (!bbox || bbox.width <= 0 || bbox.height <= 0) return null

    const pad = Math.max(1, +(Math.max(bbox.width, bbox.height) * 0.04).toFixed(2))
    const vx = +(bbox.x - pad).toFixed(2)
    const vy = +(bbox.y - pad).toFixed(2)
    const vw = +(bbox.width + pad * 2).toFixed(2)
    const vh = +(bbox.height + pad * 2).toFixed(2)

    const parser = new DOMParser()
    const doc = parser.parseFromString(svgCode, 'image/svg+xml')
    const svgEl = doc.querySelector('svg')
    if (!svgEl) return null

    svgEl.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`)
    svgEl.setAttribute('width', String(Math.round(vw)))
    svgEl.setAttribute('height', String(Math.round(vh)))

    return new XMLSerializer()
      .serializeToString(svgEl)
      .replace(/xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"\s?/g, '')
  } catch {
    return null
  }
}

// Indent only containers. Formatting mixed content adds visible spaces between text spans.
function formattedDocument(svgCode: string) {
  const doc = new DOMParser().parseFromString(svgCode, 'image/svg+xml')
  const root = doc.documentElement
  const indent = (parent: Element, depth: number) => {
    if (
      !parent.children.length ||
      depth > 100 ||
      parent.matches('text, tspan, textPath, style, title, desc, metadata') ||
      parent.getAttribute('xml:space') === 'preserve'
    )
      return
    const nodes = Array.from(parent.childNodes)
    if (
      nodes.some(
        (n) => n.nodeType === Node.CDATA_SECTION_NODE || (n.nodeType === Node.TEXT_NODE && n.textContent?.trim()),
      )
    )
      return
    const pad = '\n' + '  '.repeat(depth)
    for (const node of nodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        node.remove()
        continue
      }
      parent.insertBefore(doc.createTextNode(pad + '  '), node)
      if (node.nodeType === Node.ELEMENT_NODE) indent(node as Element, depth + 1)
    }
    parent.appendChild(doc.createTextNode(pad))
  }
  indent(root, 0)
  return root
}

export function formatSvgXml(svgCode: string): string {
  return new XMLSerializer().serializeToString(formattedDocument(svgCode))
}

export function svgToReactJsx(svgCode: string): string {
  const propName = (name: string) => {
    if (name === 'class') return 'className'
    if (name === 'tabindex') return 'tabIndex'
    if (/^(data-|aria-|--)/.test(name)) return name
    return name.replace(/[-:]([a-z])/g, (_, c: string) => c.toUpperCase())
  }
  function render(node: Node): string {
    if (node.nodeType === Node.COMMENT_NODE) return ''
    if (node.nodeType !== Node.ELEMENT_NODE) {
      const value = node.textContent || ''
      if (!value.trim() && !node.parentElement?.closest('text')) return value
      return '{' + JSON.stringify(value) + '}'
    }
    const el = node as SVGElement
    let start = '<' + el.tagName
    for (const { name, value } of Array.from(el.attributes)) {
      if (name === 'style') {
        const style = Object.fromEntries(
          Array.from(el.style).map((key) => [propName(key), el.style.getPropertyValue(key)]),
        )
        start += ' style={' + JSON.stringify(style) + '}'
      } else {
        start +=
          ' ' +
          propName(name) +
          '="' +
          value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;') +
          '"'
      }
    }
    if (!el.hasChildNodes()) return start + ' />'
    return start + '>' + Array.from(el.childNodes, render).join('') + '</' + el.tagName + '>'
  }
  return render(formattedDocument(svgCode))
}

export function svgToDataUri(svgCode: string): string {
  const encoded = encodeURIComponent(svgCode.trim()).replace(/'/g, '%27').replace(/"/g, '%22')
  return 'url("data:image/svg+xml,' + encoded + '")'
}
