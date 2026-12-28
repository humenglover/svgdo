import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointer } from 'react'
import {
  ChevronDown,
  Focus,
  Grid2X2,
  Hand,
  Maximize,
  Minus,
  MousePointer2,
  Pencil,
  Plus,
  Scan,
  Shapes,
  Spline,
  Square,
  Type,
  X,
} from 'lucide-react'
import { add, matrixOf, matrixString, nodes, round } from '@/utils/svgDom'
import { Button, Color } from './controls'
import { PathNodes } from './PathNodes'
import { useCopy } from './copy'
import type { Drawing } from './useDrawing'

type Point = { x: number; y: number }
type Camera = Point & { scale: number }
type Drag = {
  start: Point
  camera: Camera
  type: 'pan' | 'move' | 'resize' | 'draw' | 'pinch'
  distance?: number
  el?: SVGGraphicsElement
  parent?: DOMMatrix
  matrix?: DOMMatrix
  original?: string | null
  anchor?: Point
  pen?: SVGGraphicsElement
  points?: Point[]
  result?: string
}
const origin = { x: 0, y: 0, scale: 1 }
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const local = (p: Point, m: DOMMatrix) => new DOMPoint(p.x, p.y).matrixTransform(m.inverse())
function zoomCamera(camera: Camera, scale: number, from: Point, to: Point, rect: DOMRect) {
  scale = Math.max(0.08, Math.min(60, scale))
  const ratio = scale / camera.scale
  return {
    scale,
    x: to.x - from.x + camera.x * ratio + (1 - ratio) * (from.x - rect.left - rect.width / 2),
    y: to.y - from.y + camera.y * ratio + (1 - ratio) * (from.y - rect.top - rect.height / 2),
  }
}

export function Stage({ d }: { d: Drawing }) {
  const { word, ui, v, c } = useCopy()
  const stage = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const [camera, setCamera] = useState(origin)
  const [area, setArea] = useState({ w: 0, h: 0 })
  const [background, setBackground] = useState(0)
  const [grid, setGrid] = useState(true)
  const [space, setSpace] = useState(false)
  const [outline, setOutline] = useState<DOMRect | null>(null)
  const [mapping, setMapping] = useState<DOMMatrix | null>(null)
  const pointers = useRef(new Map<number, Point>())
  const drag = useRef<Drag | null>(null)
  const { width, height } = d.box
  const compact = d.mobile
  const fit = Math.max(
    0.0001,
    Math.min(
      (area.w - (compact ? 30 : Math.max(78, area.w * 0.145))) / width,
      (area.h - (d.docked ? 42 : compact ? 116 : 202)) / height,
    ),
  )
  const ratio = fit * camera.scale
  const pan = d.tool === 'pan' || space
  const zoom = (factor: number) =>
    setCamera((prev) => ({ ...prev, scale: Math.min(60, Math.max(0.08, prev.scale * factor)) }))
  useLayoutEffect(() => {
    const el = stage.current!
    const observer = new ResizeObserver(() => setArea({ w: el.clientWidth, h: el.clientHeight }))
    observer.observe(el)
    function wheel(e: WheelEvent) {
      if ((e.target as Element).closest('.floating')) return
      e.preventDefault()
      const p = { x: e.clientX, y: e.clientY }
      setCamera((prev) =>
        zoomCamera(prev, prev.scale * Math.exp(-e.deltaY * 0.002), p, p, el.getBoundingClientRect()),
      )
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => {
      observer.disconnect()
      el.removeEventListener('wheel', wheel)
    }
  }, [])
  useEffect(() => setCamera(origin), [d.fitKey, d.view, d.focus, d.docked])
  useLayoutEffect(() => {
    const container = host.current!
    // Keep SVG IDs, inherited styles and page styles in separate trees.
    const shadow = container.shadowRoot || container.attachShadow({ mode: 'open' })
    const svg = document.importNode(d.root, true)
    const { x, y, w, h } = d.box
    if (!svg.hasAttribute('viewBox')) svg.setAttribute('viewBox', [x, y, w, h].join(' '))
    svg.style.cssText +=
      ';display:block!important;width:100%!important;height:100%!important;position:static!important;overflow:hidden!important'
    svg.setAttribute('tabindex', '-1')
    shadow.replaceChildren(svg)
    d.live.current = svg
    return () => {
      d.live.current = null
    }
  }, [d.root])
  function measure() {
    const el = d.liveItem()
    const rect = stage.current!.getBoundingClientRect()
    if (!el?.getClientRects().length) {
      setOutline(null)
      setMapping(null)
      return
    }
    const ctm = el.getScreenCTM()
    setMapping(ctm ? new DOMMatrix().translate(-rect.left, -rect.top).multiply(ctm) : null)
    const b = el.getBoundingClientRect()
    setOutline(new DOMRect(b.left - rect.left, b.top - rect.top, b.width, b.height))
  }
  useLayoutEffect(measure, [d.root, d.selection, area, camera])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (d.panel || (e.target as HTMLElement).matches('input,textarea,select,[contenteditable=true]')) return
      if (e.code === 'Space' && !(e.target as Element).closest('button')) {
        e.preventDefault()
        setSpace(true)
      }
      if (e.ctrlKey || e.metaKey) {
        if (['+', '=', '-', '0'].includes(e.key)) {
          e.preventDefault()
          if (e.key === '0') setCamera(origin)
          else zoom(e.key === '-' ? 0.8 : 1.25)
        }
      }
    }
    const up = () => setSpace(false)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', up)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', up)
    }
  }, [d.panel])

  function rollback() {
    const g = drag.current
    if (g?.el) {
      if (g.original == null) g.el.removeAttribute('transform')
      else g.el.setAttribute('transform', g.original)
    }
    g?.pen?.remove()
    drag.current = null
    measure()
  }
  function start(e: ReactPointer<HTMLDivElement>) {
    const svg = d.live.current
    if (!svg || e.button > 1 || (e.target as Element).closest('.floating') || d.invalid) return
    const point = { x: e.clientX, y: e.clientY }
    pointers.current.set(e.pointerId, point)
    e.currentTarget.setPointerCapture(e.pointerId)
    if (pointers.current.size > 1) {
      rollback()
      const [a, b] = Array.from(pointers.current.values())
      drag.current = { type: 'pinch', start: middle(a, b), distance: Math.max(dist(a, b), 1), camera }
      return
    }
    const corner = (e.target as HTMLElement).dataset.corner
    const target = e.nativeEvent
      .composedPath()
      .find((n) => n instanceof SVGGraphicsElement && n !== svg && n.tagName !== 'tspan') as
      SVGGraphicsElement | undefined
    const list = nodes(svg)
    let el = corner ? list[d.selection] : target
    const selected = list[d.selection]
    if (selected?.tagName === 'g' && selected.contains(el || null)) el = selected
    if (pan || e.button === 1) {
      drag.current = { type: 'pan', start: point, camera }
    } else if (d.tool === 'draw' && svg.getScreenCTM()) {
      const parent = svg.getScreenCTM()!
      const p = local(point, parent)
      const pen = add(svg, 'path', {
        fill: 'none',
        stroke: d.ink,
        'stroke-width': round((d.penSize * d.box.unit) / 840),
        'stroke-linejoin': 'round',
        'stroke-linecap': 'round',
      })
      drag.current = { type: 'draw', start: point, camera, pen, points: [p], parent }
      d.select(-1)
    } else if (el && list.includes(el) && !d.locked(el)) {
      const parent = (el.parentNode as SVGGraphicsElement).getScreenCTM()
      if (!parent) return
      const b = el.getBoundingClientRect()
      const anchor = corner
        ? { x: corner.includes('w') ? b.right : b.left, y: corner.includes('n') ? b.bottom : b.top }
        : undefined
      drag.current = {
        type: corner ? 'resize' : 'move',
        start: point,
        camera,
        el,
        parent,
        matrix: matrixOf(el),
        original: el.getAttribute('transform'),
        anchor,
      }
      d.select(list.indexOf(el))
    } else {
      d.select(-1)
      drag.current = { type: 'pan', start: point, camera }
    }
  }
  function move(e: ReactPointer<HTMLDivElement>) {
    const g = drag.current
    if (!g || !pointers.current.has(e.pointerId)) return
    const point = { x: e.clientX, y: e.clientY }
    pointers.current.set(e.pointerId, point)
    if (g.type === 'pinch') {
      const [a, b] = Array.from(pointers.current.values())
      if (b)
        setCamera(
          zoomCamera(
            g.camera,
            (g.camera.scale * dist(a, b)) / g.distance!,
            g.start,
            middle(a, b),
            e.currentTarget.getBoundingClientRect(),
          ),
        )
      return
    }
    if (g.type === 'pan') {
      setCamera({ ...g.camera, x: g.camera.x + point.x - g.start.x, y: g.camera.y + point.y - g.start.y })
      return
    }
    const p = local(point, g.parent!)
    const start = local(g.start, g.parent!)
    if (g.type === 'draw') {
      const points = g.points!
      if (dist(points[points.length - 1], p) * ratio < 1.5) return
      points.push(p)
      g.result = (g.result || `M${round(start.x)} ${round(start.y)}`) + `L${round(p.x)} ${round(p.y)}`
      g.pen!.setAttribute('d', g.result)
      return
    }
    if (!g.result && dist(g.start, point) < (e.pointerType === 'touch' ? 6 : 2)) return
    let delta = new DOMMatrix().translate(p.x - start.x, p.y - start.y)
    if (g.anchor) {
      const a = local(g.anchor, g.parent!)
      const s = Math.max(0.02, dist(point, g.anchor) / Math.max(dist(g.start, g.anchor), 1))
      delta = new DOMMatrix().translate(a.x, a.y).scale(s).translate(-a.x, -a.y)
    }
    g.result = matrixString(delta.multiply(g.matrix!))
    g.el!.setAttribute('transform', g.result)
    measure()
  }
  function end(e: ReactPointer<HTMLDivElement>) {
    pointers.current.delete(e.pointerId)
    const g = drag.current
    if (!g) return
    if (e.type === 'pointercancel') {
      rollback()
      return
    }
    drag.current = null
    if (g.type === 'draw') {
      g.pen!.remove()
      if (g.result)
        d.edit((root) => {
          root.appendChild(g.pen!.cloneNode(true))
        })
    } else if (g.el && g.result) d.property('transform', g.result)
  }
  const percent = Math.round(ratio * 1000) / 10
  return (
    <div
      className={'stage ' + (grid ? 'dotted ' : '') + (pan ? 'grab' : d.tool === 'draw' ? 'draw' : '')}
      ref={stage}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onDoubleClick={(e) => {
        if (!(e.target as Element).closest('.floating') && d.item?.tagName === 'text') d.open('text')
      }}
    >
      <div
        className={'artboard ' + ['white-board', 'checker', 'black-board'][background]}
        style={{
          width: width * ratio,
          height: height * ratio,
          transform: `translate(calc(-50% + ${camera.x}px),calc(-50% + ${camera.y}px))`,
        }}
      >
        <div className="board-label">
          <span>{d.name}.svg</span>
          <span>
            {round(width)} × {round(height)}
          </span>
        </div>
        <div className="svg-host" ref={host} />
      </div>
      {mapping && d.editable && d.tool === 'nodes' && d.item.tagName === 'path' && !pan && (
        <PathNodes key={d.selection + '-' + d.item.getAttribute('d')} matrix={mapping} d={d} />
      )}
      {outline && (d.tool === 'select' || (d.tool === 'nodes' && !d.editable)) && (
        <div
          className="selection"
          style={{ left: outline.x, top: outline.y, width: outline.width, height: outline.height }}
        >
          {d.editable && ['nw', 'ne', 'se', 'sw'].map((k) => <span key={k} data-corner={k} className={k} />)}
        </div>
      )}
      <div className="floating brushbar">
        <Button
          title={word('select') + ' (V)'}
          active={!pan && d.tool === 'select'}
          onClick={() => d.setTool('select')}
        >
          <MousePointer2 fill="currentColor" />
        </Button>
        <Button title={word('nodeEdit') + ' (A)'} active={d.tool === 'nodes' && !pan} onClick={d.toggleNodes}>
          <Spline />
        </Button>
        <Button title={word('pan') + ' (H)'} active={pan} onClick={() => d.setTool('pan')}>
          <Hand />
        </Button>
        <i />
        <Button title={word('shapes')} className="shape-trigger" onClick={() => d.open('shapes')}>
          <Square />
          <ChevronDown size={13} />
        </Button>
        <Button title={ui.shapeText + ' (T)'} onClick={() => d.insert(-1)}>
          <Type />
        </Button>
        <Button
          title={word('draw') + ' (P)'}
          active={d.tool === 'draw'}
          onClick={() => {
            d.select(-1)
            d.setTool(d.tool === 'draw' ? 'select' : 'draw')
          }}
        >
          <Pencil />
        </Button>
        <i />
        <Button title={v('library')} onClick={() => d.open('icons')}>
          <Shapes />
        </Button>
      </div>
      {d.tool === 'draw' && !d.docked && (
        <div className="floating pen-options">
          <Color value={d.ink} label={c('panel.stroke')} change={d.setInk} />
          <input
            aria-label={c('panel.strokeWidth')}
            type="range"
            min={1}
            max={48}
            value={d.penSize}
            onChange={(e) => d.setPenSize(+e.target.value)}
          />
          {d.penSize}
          <Button title={word('close')} onClick={() => d.setTool('select')}>
            <X />
          </Button>
        </div>
      )}
      <div className="floating zoom">
        <Button title={v('toolbar.zoomOut')} onClick={() => zoom(0.8)}>
          <Minus />
        </Button>
        <Button
          title={v('toolbar.reset')}
          className="percent"
          onClick={() => setCamera({ ...origin, scale: 1 / fit })}
        >
          {percent}%
        </Button>
        <Button title={v('toolbar.zoomIn')} onClick={() => zoom(1.25)}>
          <Plus />
        </Button>
        <i />
        <Button title={v('toolbar.fit')} onClick={() => setCamera(origin)}>
          <Scan />
        </Button>
      </div>
      <div className="floating view-options">
        <Button title={word('grid')} active={grid} onClick={() => setGrid(!grid)}>
          <Grid2X2 />
        </Button>
        <Button title={word('background')} onClick={() => setBackground((background + 1) % 3)}>
          <span className={'sample-bg ' + ['checker', 'black-board', 'white-board'][background]} />
        </Button>
        <i />
        <Button title={word('focus')} active={d.focus} onClick={() => d.setFocus(!d.focus)}>
          {d.focus ? <Focus /> : <Maximize />}
        </Button>
      </div>
    </div>
  )
}
