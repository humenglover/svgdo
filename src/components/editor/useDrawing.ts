import { useEffect, useMemo, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import {
  attr,
  bounds,
  documentColors,
  duplicate,
  matrixOf,
  matrixString,
  nodes,
  outlineShape,
  parse,
  readSvg,
  readText,
  round,
  shape,
  toPath,
  transform,
  xml,
} from '@/utils/svgDom'
import { autoFitSvgViewBox } from '@/utils/svgTools'
import { useCopy } from './copy'
import { birdLayers, templates } from './templates'

export type Tool = 'select' | 'pan' | 'draw' | 'nodes'
export type View = 'canvas' | 'split' | 'code'
export type Panel =
  | 'assets'
  | 'layers'
  | 'design'
  | 'optimize'
  | 'palette'
  | 'new'
  | 'import'
  | 'paste'
  | 'url'
  | 'icons'
  | 'export'
  | 'menu'
  | 'shortcuts'
  | 'rename'
  | 'replace'
  | 'templates'
  | 'text'
  | 'shapes'
export type Drawing = ReturnType<typeof useDrawing>
export type Edit = (root: SVGSVGElement, item?: SVGGraphicsElement) => SVGGraphicsElement | null | void
type Snapshot = { code: string; original: string; name: string; template: number }
type RecordEntry = { value: Snapshot; group: string; time: number }

export function useDrawing(preset: string) {
  const { word, c, ui } = useCopy()
  const names = word('templateNames').split('|')
  const [history, setHistory] = useState<{ list: RecordEntry[]; index: number }>(() => ({
    list: [{ value: { code: templates[0], original: templates[0], name: '', template: 0 }, group: '', time: 0 }],
    index: 0,
  }))
  const file = history.list[history.index].value
  const { code } = file
  const name = file.name || names[file.template] || word('untitled')
  const [saved, setSaved] = useState(code)
  const [invalid, setInvalid] = useState(false)
  const dirty = invalid || (code !== file.original && code !== saved)
  const [selection, setSelection] = useState(preset === 'editor' ? birdLayers.length - 1 : -1)
  const [tool, setTool] = useState<Tool>(preset === 'editor' ? 'nodes' : 'select')
  const [view, setView] = useState<View>(preset === 'viewer' ? 'split' : 'canvas')
  const [panel, setPanel] = useState<Panel | null>(null)
  const [left, setLeft] = useState<'assets' | 'layers'>('layers')
  const [right, setRight] = useState<'design' | 'optimize'>(preset === 'optimize' ? 'optimize' : 'design')
  const [pending, setPending] = useState<Snapshot | null>(null)
  const [focus, setFocus] = useState(false)
  const [fitKey, setFitKey] = useState(0)
  const [ink, setInk] = useState('#123823')
  const [penSize, setPenSize] = useState(6)
  const live = useRef<SVGSVGElement | null>(null)
  const [mobile, setMobile] = useState(() => matchMedia('(max-width: 920px)').matches)
  const docked =
    mobile &&
    view === 'canvas' &&
    (panel === 'design' || panel === 'palette' || panel === 'text' || panel === 'layers')
  const { root, elements, colors, box } = useMemo(() => {
    const root = parse(code)
    return { root, elements: nodes(root), box: bounds(root), colors: documentColors(root) }
  }, [code])
  const item = elements[selection]
  const layerName = (el: SVGGraphicsElement) => {
    const index = file.template === 0 ? birdLayers.findIndex(([id]) => el.id === id) : -1
    return (
      el.dataset.name ||
      (index >= 0 ? word('wingNames').split('|')[index] : el.id) ||
      (el.tagName === 'text' ? readText(el).split('\n')[0] : '') ||
      ''
    )
  }
  const locked = (e?: Element) => !!e?.closest('[data-locked="true"]')
  const editable = !!item && !locked(item)
  const liveItem = () => (live.current ? nodes(live.current)[selection] : undefined)
  const canUndo = history.index > 0
  const canRedo = history.index < history.list.length - 1

  useEffect(() => {
    const media = matchMedia('(max-width: 920px)')
    const change = () => {
      setMobile(media.matches)
      setFocus(false)
    }
    media.addEventListener('change', change)
    if (preset === 'optimize' && media.matches) setPanel('optimize')
    return () => media.removeEventListener('change', change)
  }, [preset])
  const loadRef = useRef(load)
  loadRef.current = load
  useEffect(() => {
    const consume = (detail?: { code: string; name: string }) => {
      if (!detail?.code) return
      delete (window as Window & { __svgdoPendingFile?: { code: string; name: string } }).__svgdoPendingFile
      loadRef.current(detail.code, detail.name || 'image.svg')
    }
    const pendingFile = (window as Window & { __svgdoPendingFile?: { code: string; name: string } }).__svgdoPendingFile
    if (pendingFile) consume(pendingFile)
    const onOpen = (event: Event) => consume((event as CustomEvent<{ code: string; name: string }>).detail)
    window.addEventListener('svgdo:open-file', onOpen)
    return () => window.removeEventListener('svgdo:open-file', onOpen)
  }, [])
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function commit(value: Snapshot, group = '') {
    setHistory((prev) => {
      const current = prev.list[prev.index]
      if (
        current.value.code === value.code &&
        current.value.name === value.name &&
        value.original === current.value.original
      )
        return prev
      const time = Date.now()
      const merge =
        group && group === current.group && time - current.time < 700 && prev.index === prev.list.length - 1
      const list = prev.list.slice(0, prev.index + (merge ? 0 : 1))
      list.push({ value, group, time })
      let cost = 0
      for (let i = list.length - 1; i >= 0; i--) {
        cost += list[i].value.code.length
        if ((cost > 14_000_000 && i < list.length - 2) || list.length - i > 150) {
          list.splice(0, i + 1)
          break
        }
      }
      return { list, index: list.length - 1 }
    })
  }
  function update(next: string, group = '', index = selection) {
    commit({ ...file, code: next }, group)
    setSelection(index)
    if (index < 0 && tool === 'nodes') setTool('select')
    setInvalid(false)
  }
  function edit(fn: Edit, group = '') {
    if (invalid) return
    const copy = root.cloneNode(true) as SVGSVGElement
    const el = nodes(copy)[selection]
    const target = fn(copy, el)
    update(xml(copy), group, target === null ? -1 : target ? nodes(copy).indexOf(target) : selection)
  }
  function browse(delta: number) {
    const index = history.index + delta
    if (!history.list[index] || invalid) return
    if (panel === 'text') setPanel(null)
    setHistory({ ...history, index })
    setTool('select')
    setSelection(-1)
    if (file.original !== history.list[index].value.original) setFitKey((key) => key + 1)
  }
  function select(index: number) {
    if (docked && panel === 'text' && index !== selection) setPanel(null)
    setSelection(index)
    if (index >= 0) {
      setRight('design')
      if (elements[index]?.tagName !== 'path' || tool !== 'nodes') setTool('select')
    } else if (tool === 'nodes') setTool('select')
  }
  function toggleNodes() {
    if (tool === 'nodes') {
      setTool('select')
      return
    }
    if (editable && item.tagName === 'path') {
      setTool('nodes')
      return
    }
    if (editable && liveItem()) {
      const data = outlineShape(liveItem()!)
      if (data) {
        edit((_, el) => toPath(el!, data))
        setTool('nodes')
        return
      }
    }
    const find = elements.findIndex((el) => el.tagName === 'path' && !locked(el))
    if (find >= 0) {
      select(find)
      setTool('nodes')
    } else toast(word('noLayers'))
  }
  function open(panel: Panel | null) {
    if (invalid && panel) {
      toast.error(c('error.invalidSvg'))
      return
    }
    setPanel(panel)
  }
  function openFile(next: Snapshot) {
    commit(next)
    setSelection(next.template === 0 ? birdLayers.length - 1 : -1)
    setTool(next.template === 0 ? 'nodes' : 'select')
    setLeft('layers')
    setPending(null)
    setPanel(preset === 'export' ? 'export' : preset === 'optimize' && mobile ? 'optimize' : null)
    setRight(preset === 'optimize' ? 'optimize' : 'design')
    setView(preset === 'viewer' ? 'split' : 'canvas')
    setFitKey((key) => key + 1)
    setInvalid(false)
  }
  function load(source: string, filename: string, template = -1) {
    try {
      const code = template >= 0 ? templates[template] : readSvg(source)
      const next = {
        code,
        original: code,
        name: template >= 0 ? '' : filename.replace(/\.svg$/i, '') || word('untitled'),
        template,
      }
      if (dirty) {
        setPending(next)
        setPanel('replace')
      } else openFile(next)
      return true
    } catch {
      toast.error(c('error.invalidSvg'))
      return false
    }
  }
  function insert(index: number) {
    setView(view === 'code' ? 'canvas' : view)
    edit((root) => shape(root, index, word('text')))
    setTool('select')
    setRight('design')
    setFocus(false)
    setPanel(index === -1 && mobile ? 'text' : null)
  }
  function property(key: string, value: string | number, group = '') {
    if (editable)
      edit(
        (_, el) => {
          attr(el!, key, value)
        },
        group && group + selection,
      )
  }
  function move(dx: number, dy: number) {
    const el = liveItem()
    if (!editable || !el) return
    const m = new DOMMatrix().translate(dx, dy).multiply(matrixOf(el))
    property('transform', matrixString(m), 'move')
  }
  function layer(action: 'duplicate' | 'delete' | 'front' | 'back' | 'up' | 'down') {
    if (!editable) return
    edit((_, node) => {
      const el = node!
      if (action === 'delete') {
        el.remove()
        return null
      }
      if (action === 'duplicate') return duplicate(el)
      if (action === 'front') el.parentNode!.appendChild(el)
      if (action === 'back') el.parentNode!.insertBefore(el, el.parentNode!.firstChild)
      if (action === 'up') el.nextElementSibling?.after(el)
      if (action === 'down') el.previousElementSibling?.before(el)
      return el
    })
  }
  function turn(angle: number, sx = 1, sy = 1) {
    if (item) {
      const el = liveItem()
      if (el) property('transform', transform(root, el, angle, sx, sy)!)
    } else
      edit((r) => {
        transform(r, undefined, angle, sx, sy)
      })
  }
  function resize(width: number, height: number) {
    edit((r) => {
      if (!r.getAttribute('viewBox')) r.setAttribute('viewBox', [box.x, box.y, box.w, box.h].join(' '))
      attr(r, 'width', round(width))
      attr(r, 'height', round(height))
    })
  }
  function crop() {
    const result = autoFitSvgViewBox(code, live.current)
    if (result) {
      update(result)
      setFitKey((key) => key + 1)
      toast.success(ui.fitSuccess)
    }
  }
  return {
    file,
    code,
    name,
    layerName,
    dirty,
    invalid,
    setInvalid,
    markSaved: () => setSaved(code),
    root,
    elements,
    colors,
    box,
    item,
    selection,
    select,
    locked,
    editable,
    live,
    liveItem,
    mobile,
    docked,
    toggleNodes,
    tool,
    setTool,
    view,
    setView,
    panel,
    open,
    left,
    setLeft,
    right,
    setRight,
    focus,
    setFocus,
    ink,
    setInk,
    penSize,
    setPenSize,
    fitKey,
    fit: () => setFitKey((key) => key + 1),
    canUndo,
    canRedo,
    browse,
    update,
    edit,
    load,
    pending,
    confirm: () => pending && openFile(pending),
    rename: (name: string) => commit({ ...file, name }),
    insert,
    property,
    move,
    layer,
    turn,
    resize,
    crop,
    names,
  }
}
