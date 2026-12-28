import { useState } from 'react'
import toast from 'react-hot-toast'
import { Copy, Download, LoaderCircle } from 'lucide-react'
import { svgToDataUri, svgToReactJsx } from '@/utils/svgTools'
import { attr, parse, xml } from '@/utils/svgDom'
import { Dimensions } from './PropertiesPanel'
import { Button, Color, Section } from './editor/controls'
import { useCopy } from './editor/copy'
import type { Drawing } from './editor/useDrawing'

function download(blob: Blob, name: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
export function saveSvg(d: Drawing) {
  download(new Blob([d.code], { type: 'image/svg+xml;charset=utf-8' }), d.name + '.svg')
  d.markSaved()
}

async function rasterize(d: Drawing, format: string, width: number, height: number, bg: string, quality: number) {
  const root = parse(d.code)
  if (!root.getAttribute('viewBox')) root.setAttribute('viewBox', [d.box.x, d.box.y, d.box.w, d.box.h].join(' '))
  attr(root, 'width', width)
  attr(root, 'height', height)
  const url = URL.createObjectURL(new Blob([xml(root)], { type: 'image/svg+xml;charset=utf-8' }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')!
    if (bg) {
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, width, height)
    }
    ctx.drawImage(image, 0, 0, width, height)
    const type = 'image/' + format
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality / 100))
    if (!blob || blob.type !== type) throw Error(format)
    download(blob, d.name + '.' + format)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function copyCode(code: string, message: string, error: string) {
  try {
    await navigator.clipboard.writeText(code)
    toast.success(message, { id: 'copy' })
  } catch {
    toast.error(error)
  }
}

export function ExportPanel({ d, png }: { d: Drawing; png: boolean }) {
  const { v, c, ui, word } = useCopy()
  const [format, setFormat] = useState(png ? 'png' : 'svg')
  const [bg, setBg] = useState('')
  const [quality, setQuality] = useState(92)
  const [busy, setBusy] = useState(false)
  const [size, setSize] = useState({ w: Math.round(d.box.width) || 1, h: Math.round(d.box.height) || 1 })
  const { w, h } = size
  const background = bg || (format === 'jpeg' ? '#ffffff' : '')
  const valid = format === 'svg' || (w > 0 && h > 0 && w <= 16384 && h <= 16384 && w * h <= 32_000_000)
  const label = c('export') + ' ' + format.toUpperCase()
  async function save() {
    setBusy(true)
    try {
      if (format === 'svg') saveSvg(d)
      else await rasterize(d, format, w, h, background, quality)
      d.open(null)
      toast.success(v('export.downloading'), { id: 'download' })
    } catch {
      toast.error(c('error.exportFailed'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <Section title={v('exportPanel.format')}>
        <div className="segmented">
          {['svg', 'png', 'webp', 'jpeg'].map((f) => (
            <button key={f} aria-pressed={format === f} onClick={() => setFormat(f)}>
              {f.toUpperCase()}
            </button>
          ))}
        </div>
        {format !== 'svg' && (
          <>
            <Dimensions width={w} height={h} resize={(w, h) => setSize({ w: Math.round(w), h: Math.round(h) })} />
            <div className="action-row">
              {[1, 2, 3, 4].map((s) => (
                <Button
                  key={s}
                  title={s + '×'}
                  active={Math.round(s * d.box.width) === w && Math.round(s * d.box.height) === h}
                  onClick={() => setSize({ w: Math.round(d.box.width * s), h: Math.round(d.box.height * s) })}
                >
                  {s}×
                </Button>
              ))}
            </div>
            <div className="field-row">
              <span>{v('exportPanel.background')}</span>
              {['', '#ffffff', '#000000'].map((hex, i) => (
                <Button
                  key={i}
                  title={v('export.' + ['bgTransparent', 'bgWhite', 'bgBlack'][i])}
                  disabled={!hex && format === 'jpeg'}
                  active={background === hex}
                  onClick={() => setBg(hex)}
                >
                  <i className={'swatch ' + (!hex ? 'checker' : '')} style={{ backgroundColor: hex }} />
                </Button>
              ))}
              <Color label={v('exportPanel.custom')} value={bg || '#d1fc54'} change={setBg} />
            </div>
            {format !== 'png' && (
              <label className="field-row">
                {word('quality')}
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={quality}
                  onChange={(e) => setQuality(+e.target.value)}
                />
                {quality}%
              </label>
            )}
          </>
        )}
        {!valid && <p className="danger">{word('invalidSize')}</p>}
        <Button title={label} className="accent wide" onClick={save} disabled={busy || !valid}>
          {busy ? <LoaderCircle className="animate-spin" /> : <Download />}
          {label}
        </Button>
      </Section>
      <Section title={ui.devExport}>
        <div className="action-row">
          {[ui.copySvg, ui.copyJsx, ui.copyDataUri].map((title, i) => (
            <Button
              key={title}
              title={title}
              onClick={() =>
                copyCode(
                  i === 1 ? svgToReactJsx(d.code) : i === 2 ? svgToDataUri(d.code) : d.code,
                  ui.copied,
                  c('error.copyFailed'),
                )
              }
            >
              <Copy />
              {['SVG', 'JSX', 'Data URI'][i]}
            </Button>
          ))}
        </div>
      </Section>
    </>
  )
}
