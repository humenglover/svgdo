import { useMemo, useRef, useState, type PointerEvent } from 'react'
import svgpath from 'svgpath'
import { round } from '@/utils/svgDom'
import type { Drawing } from './useDrawing'
import { useCopy } from './copy'

type Pair = { x: number; y: number }
type Command = { type: string; points: Pair[] }
type Handle = { index: number; point: number }
const same = (a?: Pair, b?: Pair) => a && b && Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6

// Expand shorthand only while editing, keeping the source untouched on simple selection.
function segments(data: string) {
  const result: Command[] = []
  svgpath(data)
    .abs()
    .unshort()
    .unarc()
    .iterate(([command, ...coords], _, x, y) => {
      let type = command.toUpperCase()
      const values = coords as number[]
      if (type === 'H') {
        values.push(y)
        type = 'L'
      }
      if (type === 'V') {
        values.unshift(x)
        type = 'L'
      }
      const points: Pair[] = []
      for (let i = 0; i < values.length; i += 2) points.push({ x: values[i], y: values[i + 1] })
      result.push({ type, points })
    })
  return result
}
const encode = (items: Command[]) =>
  items.map(({ type, points }) => type + points.map((p) => round(p.x) + ' ' + round(p.y)).join(' ')).join('')
function buildHandles(items: Command[]) {
  const anchors: Handle[][] = [],
    controls: { handle: Handle; anchor: Handle }[] = []
  let start = -1
  items.forEach(({ type, points }, index) => {
    if (type === 'M') start = anchors.length
    if (type === 'Z' || !points.length) return
    const end = { index, point: points.length - 1 }
    const previous = anchors.at(-1)?.[0]
    const first = anchors[start]?.[0]
    if (type === 'C' || type === 'Q') {
      if (previous) controls.push({ handle: { index, point: 0 }, anchor: previous })
      controls.push({ handle: { index, point: points.length - 2 }, anchor: end })
    }
    if (first && items[index + 1]?.type === 'Z' && same(items[first.index].points[first.point], points.at(-1))) {
      anchors[start].push(end)
    } else anchors.push([end])
  })
  return { anchors, controls }
}

export function PathNodes({ d, matrix }: { d: Drawing; matrix: DOMMatrix }) {
  const { word } = useCopy()
  const data = d.item.getAttribute('d') || ''
  const [draft, setDraft] = useState<Command[] | null>(null)
  const base = useMemo(() => segments(data), [data])
  const items = draft || base
  const { anchors, controls } = useMemo(() => buildHandles(base), [base])
  const drag = useRef<{ start: Pair; handles: Handle[]; pointerId: number } | null>(null)
  const project = ({ index, point }: Handle) => matrix.transformPoint(items[index].points[point])
  const equal = (a: Handle, b: Handle) => a.index === b.index && a.point === b.point
  function begin(e: PointerEvent, handles: Handle[], control = false) {
    if (e.button !== 0 || drag.current) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    const linked = control
      ? []
      : controls.filter((c) => handles.some((h) => equal(h, c.anchor))).map((c) => c.handle)
    drag.current = {
      pointerId: e.pointerId,
      start: { x: e.clientX, y: e.clientY },
      handles: [...handles, ...linked],
    }
  }
  function move(e: PointerEvent) {
    const g = drag.current
    if (!g || g.pointerId !== e.pointerId) return
    e.stopPropagation()
    const inverse = matrix.inverse()
    const delta = inverse.transformPoint({ x: e.clientX - g.start.x, y: e.clientY - g.start.y, w: 0 })
    const next = base.map(({ type, points }, index) => ({
      type,
      points: points.map((p, point) =>
        g.handles.some((h) => equal(h, { index, point })) ? { x: p.x + delta.x, y: p.y + delta.y } : p,
      ),
    }))
    setDraft(next)
    d.liveItem()?.setAttribute('d', encode(next))
  }
  function end(e: PointerEvent) {
    if (drag.current?.pointerId !== e.pointerId) return
    e.stopPropagation()
    if (e.type === 'pointerup' && draft) d.property('d', encode(draft))
    else d.liveItem()?.setAttribute('d', data)
    setDraft(null)
    drag.current = null
  }
  return (
    <svg
      className="node-overlay"
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      aria-label={word('nodeEdit')}
    >
      <path
        d={draft ? encode(draft) : data}
        transform={matrix.toString()}
        fill="none"
        vectorEffect="non-scaling-stroke"
        strokeWidth="1.6"
      />
      {controls.map(({ anchor, handle }, i) => {
        const a = project(anchor),
          h = project(handle)
        return <line key={i} x1={a.x} y1={a.y} x2={h.x} y2={h.y} strokeWidth="1.2" />
      })}
      {controls.map(({ handle }, i) => {
        const h = project(handle)
        return (
          <g
            className="control-point"
            key={i}
            transform={`translate(${h.x} ${h.y})`}
            onPointerDown={(e) => begin(e, [handle], true)}
          >
            <circle r={d.mobile ? 15 : 9} fill="transparent" stroke="none" />
            <circle r={d.mobile ? 4.5 : 4} />
          </g>
        )
      })}
      {anchors.map((handles, i) => {
        const a = project(handles[0])
        return (
          <g
            className="anchor-point"
            key={i}
            transform={`translate(${a.x} ${a.y})`}
            onPointerDown={(e) => begin(e, handles)}
          >
            <circle r={d.mobile ? 16 : 9} fill="transparent" stroke="none" />
            <rect x={-5} y={-5} width={10} height={10} rx="1.5" strokeWidth="2" />
          </g>
        )
      })}
    </svg>
  )
}
