import { useLayoutEffect, useState } from 'react'
import { SelectMenu } from './ui/SelectMenu'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Bold,
  Check,
  ChevronDown,
  ChevronRight,
  CopyPlus,
  Crop,
  FlipHorizontal2,
  FlipVertical2,
  Italic,
  Link2,
  Link2Off,
  LockKeyholeOpen,
  Spline,
  RotateCcw,
  RotateCw,
  Trash2,
  X,
} from 'lucide-react'
import {
  asHex,
  attr,
  documentColors,
  palettes,
  recolor,
  round,
  sizeLabel,
  matrixOf,
  matrixString,
  readText,
  writeText,
} from '@/utils/svgDom'
import { optimizeSVG } from '@/utils/svgOptimize'
import { Button, Close, Color, NumberBox, Section } from './editor/controls'
import { useCopy } from './editor/copy'
import type { Drawing } from './editor/useDrawing'

export function ThemePanel({ d }: { d: Drawing }) {
  const { word, ui } = useCopy()
  const [expanded, expand] = useState(false)
  const [target, setTarget] = useState('')
  const [newHex, setHex] = useState('')
  const labels = word('themeNames').split('|')
  const large = expanded
  return (
    <>
      <Section title={word('colors')} extra={<span className="count">{d.colors.length}</span>}>
        <div className="swatches">
          {d.colors.slice(0, large ? undefined : 12).map((hex) => (
            <button
              key={hex}
              title={hex}
              aria-label={hex}
              aria-pressed={target === hex}
              style={{ background: hex }}
              onClick={() => {
                setTarget(hex === target ? '' : hex)
                setHex(hex)
              }}
            />
          ))}
        </div>
        {d.colors.length > 12 && (
          <button className="expand" onClick={() => expand(!expanded)}>
            {large ? word('close') : '+' + (d.colors.length - 12)}
            <ChevronDown size={14} />
          </button>
        )}
        {!d.colors.length && <p className="muted">{ui.noHexColors}</p>}
        {d.colors.includes(target) && (
          <div className="field-row">
            <Color label={word('replace')} value={asHex(newHex) || target} change={setHex} />
            <input className="field" aria-label="HEX" value={newHex} onChange={(e) => setHex(e.target.value)} />
            <Button
              title={word('apply')}
              disabled={!asHex(newHex)}
              className="accent"
              onClick={() => {
                d.edit((root) => {
                  documentColors(root, new Map([[target, asHex(newHex)]]))
                })
                setTarget('')
              }}
            >
              <Check />
            </Button>
            <Close onClick={() => setTarget('')} />
          </div>
        )}
      </Section>
      {!!d.colors.length && (
        <Section title={word('palettes')}>
          <div className="palettes">
            {palettes.map((colors, i) => (
              <button key={i} onClick={() => d.edit((root) => recolor(root, colors))}>
                <span>
                  {colors.map((color) => (
                    <i key={color} style={{ background: color }} />
                  ))}
                </span>
                {labels[i]}
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
        </Section>
      )}
    </>
  )
}

export function Optimize({ d }: { d: Drawing }) {
  const { v, word } = useCopy()
  const [mode, setMode] = useState<'safe' | 'aggressive'>('safe')
  const result = optimizeSVG(d.code, mode)
  const delta = Math.max(0, 1 - new Blob([result]).size / new Blob([d.code]).size)
  return (
    <Section title={v('optimize.title')}>
      <div className="stats">
        <span>{sizeLabel(d.code)}</span>→<strong>{sizeLabel(delta ? result : d.code)}</strong>
      </div>
      <div className="segmented">
        {(['safe', 'aggressive'] as const).map((m) => (
          <button key={m} aria-pressed={m === mode} onClick={() => setMode(m)}>
            {v('optimize.mode' + (m === 'safe' ? 'Safe' : 'Aggressive'))}
          </button>
        ))}
      </div>
      <p className="muted">{word(mode === 'safe' ? 'safe' : 'strong')}</p>
      <Button
        title={v('optimize.btnOptimize')}
        disabled={!delta}
        className="accent wide"
        onClick={() => {
          d.update(result, '', -1)
          d.open(null)
        }}
      >
        {delta
          ? v('optimize.btnOptimize') + '  −' + (delta * 100).toFixed(1) + '%'
          : v('optimize.alreadyOptimized')}
      </Button>
      <Button
        title={v('optimize.copyOriginal')}
        className="soft wide"
        disabled={d.code === d.file.original}
        onClick={() => d.update(d.file.original, '', -1)}
      >
        <RotateCcw />
        {v('optimize.copyOriginal')}
      </Button>
    </Section>
  )
}

function Transform({ d }: { d: Drawing }) {
  const { p, v, word } = useCopy()
  return (
    <div className="action-row">
      <Button title={p('rotate') + ' −90°'} onClick={() => d.turn(-90)}>
        <RotateCcw />
      </Button>
      <Button title={p('rotate') + ' 90°'} onClick={() => d.turn(90)}>
        <RotateCw />
      </Button>
      <Button title={v('transform.flipH')} onClick={() => d.turn(0, -1, 1)}>
        <FlipHorizontal2 />
      </Button>
      <Button title={v('transform.flipV')} onClick={() => d.turn(0, 1, -1)}>
        <FlipVertical2 />
      </Button>
      {!d.item && (
        <Button title={word('crop')} disabled={!d.elements.length} onClick={d.crop}>
          <Crop />
        </Button>
      )}
    </div>
  )
}

export function Dimensions({
  width,
  height,
  resize,
}: {
  width: number
  height: number
  resize: (w: number, h: number) => void
}) {
  const { p, word } = useCopy()
  const [linked, setLinked] = useState(true)
  return (
    <div className="field-row">
      <NumberBox
        label={p('width')}
        caption="W"
        value={round(width)}
        min={0.01}
        change={(w) => resize(w, linked ? Math.max(0.01, round((height * w) / width)) : height)}
      />
      <Button title={linked ? word('unlock') : word('lock')} onClick={() => setLinked(!linked)}>
        {linked ? <Link2 /> : <Link2Off />}
      </Button>
      <NumberBox
        label={p('height')}
        caption="H"
        value={round(height)}
        min={0.01}
        change={(h) => resize(linked ? Math.max(0.01, round((width * h) / height)) : width, h)}
      />
    </div>
  )
}
const fonts = [
  'Arial, Microsoft YaHei, sans-serif',
  'Microsoft YaHei',
  'PingFang SC',
  'SimSun',
  'KaiTi',
  'Georgia',
  'Times New Roman',
  'Verdana',
  'Impact',
  'Courier New',
  'monospace',
]
export function TextSettings({ d }: { d: Drawing }) {
  const { word, ui } = useCopy()
  const el = d.item
  if (el?.tagName !== 'text') return null
  const val = (key: string) => el.style.getPropertyValue(key) || el.getAttribute(key) || ''
  const content = readText(el)
  const step = el.children[1]?.getAttribute('dy')
  const font = val('font-family') || fonts[0]
  const bold = val('font-weight') === 'bold' || Number(val('font-weight')) >= 600
  const italic = val('font-style') === 'italic'
  return (
    <Section title={ui.shapeText}>
      <textarea
        className="field text-input"
        rows={2}
        onFocus={(e) => e.currentTarget.select()}
        aria-label={ui.shapeText}
        value={content}
        placeholder={word('text')}
        onChange={(e) =>
          d.edit((_, item) => {
            writeText(item!, e.target.value)
          }, 'text' + d.selection)
        }
      />
      <SelectMenu
        ariaLabel={word('font')}
        align="stretch"
        value={font}
        className="editor-select-field"
        options={Array.from(new Set([...fonts, font])).map((f) => ({
          value: f,
          label: f.split(',')[0],
          fontFamily: f,
        }))}
        onChange={(next) => d.property('font-family', next)}
      />
      <div className="field-row">
        <NumberBox
          label={word('fontSize')}
          caption="T"
          value={parseFloat(val('font-size')) || 16}
          min={0.01}
          change={(n) => d.property('font-size', n)}
        />
        <NumberBox
          label={word('spacing')}
          caption="↔"
          value={parseFloat(val('letter-spacing')) || 0}
          change={(n) => d.property('letter-spacing', n)}
        />
      </div>
      {content.includes('\n') && step?.endsWith('em') && (
        <div className="field-row">
          <span>{word('lineHeight')}</span>
          <NumberBox
            label={word('lineHeight')}
            value={parseFloat(step)}
            step={0.05}
            min={0.1}
            max={12}
            unit="em"
            change={(n) =>
              d.edit((_, item) => {
                for (const line of Array.from(item!.children).slice(1)) line.setAttribute('dy', n + 'em')
              })
            }
          />
        </div>
      )}
      <div className="action-row">
        <Button title={word('bold')} active={bold} onClick={() => d.property('font-weight', bold ? 400 : 700)}>
          <Bold />
        </Button>
        <Button
          title={word('italic')}
          active={italic}
          onClick={() => d.property('font-style', italic ? 'normal' : 'italic')}
        >
          <Italic />
        </Button>
        {[AlignLeft, AlignCenter, AlignRight].map((Icon, i) => {
          const key = ['start', 'middle', 'end'][i]
          return (
            <Button
              title={word('align').split('|')[i]}
              key={key}
              active={(val('text-anchor') || 'start') === key}
              onClick={() => d.property('text-anchor', key)}
            >
              <Icon />
            </Button>
          )
        })}
      </div>
    </Section>
  )
}

function Geometry({ d }: { d: Drawing }) {
  const { word, p } = useCopy()
  const [box, setBox] = useState({ x: 0, y: 0, w: 0, h: 0, rotation: 0 })
  useLayoutEffect(() => {
    const el = d.liveItem()
    if (!el?.getClientRects().length) return
    const b = el.getBBox()
    const screen = DOMMatrix.fromMatrix(d.live.current!.getScreenCTM()!).inverse().multiply(el.getScreenCTM()!)
    const corners = [b.x, b.x + b.width].flatMap((x) =>
      [b.y, b.y + b.height].map((y) => screen.transformPoint({ x, y })),
    )
    const xs = corners.map((p) => p.x),
      ys = corners.map((p) => p.y)
    const x = Math.min(...xs),
      y = Math.min(...ys)
    const m = matrixOf(el)
    const display = (n: number) => Math.round(n * 100) / 100
    setBox({
      x: display(x),
      y: display(y),
      w: display(Math.max(...xs) - x),
      h: display(Math.max(...ys) - y),
      rotation: display((Math.atan2(m.b, m.a) * 180) / Math.PI),
    })
  }, [d.item, d.view])
  // Express a canvas-space edit in the parent's coordinates, including nested groups.
  function change(delta: DOMMatrix) {
    const el = d.liveItem()
    if (!el) return
    const parent = el.parentNode as SVGGraphicsElement
    const local = DOMMatrix.fromMatrix(d.live.current!.getScreenCTM()!).inverse().multiply(parent.getScreenCTM()!)
    const result = local.inverse().multiply(delta).multiply(local).multiply(matrixOf(el))
    if (Number.isFinite(result.a)) d.property('transform', matrixString(result))
  }
  const path = d.item.tagName === 'path'
  return (
    <Section title={word('position')} extra={<span className="unit">px</span>}>
      <div className="field-row">
        <NumberBox
          label="X"
          caption="X"
          value={box.x}
          change={(x) => change(new DOMMatrix().translate(x - box.x, 0))}
        />
        <NumberBox
          label="Y"
          caption="Y"
          value={box.y}
          change={(y) => change(new DOMMatrix().translate(0, y - box.y))}
        />
      </div>
      <div className="field-row">
        <NumberBox
          label={p('width')}
          caption="W"
          value={box.w}
          min={0.001}
          change={(w) => {
            if (box.w)
              change(
                new DOMMatrix()
                  .translate(box.x, box.y)
                  .scale(w / box.w, 1)
                  .translate(-box.x, -box.y),
              )
          }}
        />
        <NumberBox
          label={p('height')}
          caption="H"
          value={box.h}
          min={0.001}
          change={(h) => {
            if (box.h)
              change(
                new DOMMatrix()
                  .translate(box.x, box.y)
                  .scale(1, h / box.h)
                  .translate(-box.x, -box.y),
              )
          }}
        />
      </div>
      <div className="field-row">
        <NumberBox
          label={p('rotate')}
          caption="∠"
          value={box.rotation}
          unit="°"
          change={(angle) => d.turn(angle - box.rotation)}
        />
        <Transform d={d} />
      </div>
      {path ? (
        <Button
          title={word('nodeEdit')}
          className="node-toggle"
          active={d.tool === 'nodes'}
          onClick={d.toggleNodes}
        >
          <Spline />
          {word('nodeEdit')}
        </Button>
      ) : (
        d.item.matches('rect,circle,ellipse,polygon,polyline,line') && (
          <Button title={word('convert')} className="soft wide" onClick={d.toggleNodes}>
            <Spline />
            {word('convert')}
          </Button>
        )
      )}
    </Section>
  )
}

function Appearance({ d }: { d: Drawing }) {
  const { p } = useCopy()
  const [style, setStyle] = useState<Record<string, string>>({})
  useLayoutEffect(() => {
    const el = d.liveItem()
    if (!el) return
    const style = getComputedStyle(el)
    setStyle({ fill: style.fill, stroke: style.stroke, 'stroke-width': style.strokeWidth, opacity: style.opacity })
  }, [d.item, d.view])
  const val = (key: string) => d.item.style.getPropertyValue(key) || d.item.getAttribute(key) || style[key] || ''
  const opacity = Math.round(Number(val('opacity') || 1) * 100)
  return (
    <Section title={p('appearance')}>
      {['fill', 'stroke'].map((key) => {
        const raw = val(key),
          color = asHex(raw) || asHex(style[key] || '')
        return (
          <div className="field-row" key={key}>
            <span>{p(key)}</span>
            <Color label={p(key)} value={color} change={(hex) => d.property(key, hex, key)} />
            <input
              className="field"
              aria-label={p(key) + ' HEX'}
              key={raw}
              placeholder={p('placeholder')}
              defaultValue={color || (raw === 'none' ? '' : raw)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.currentTarget.blur()
              }}
              onBlur={(e) => {
                const value = e.target.value.trim()
                if ((value && CSS.supports('color', value)) || value === 'none') d.property(key, value)
                else if (!value && raw !== 'none') d.property(key, 'none')
                else e.target.value = color || raw
              }}
            />
            <Button title={p('clearColor')} onClick={() => d.property(key, 'none')}>
              <X />
            </Button>
          </div>
        )
      })}
      <div className="field-row">
        <span>{p('strokeWidth')}</span>
        <NumberBox
          label={p('strokeWidth')}
          min={0}
          step={0.1}
          value={parseFloat(val('stroke-width')) || 0}
          change={(n) => d.property('stroke-width', n)}
        />
      </div>
      <label className="field-row">
        <span>{p('opacity')}</span>
        <input
          type="range"
          value={opacity}
          min="0"
          max="100"
          onChange={(e) => d.property('opacity', Number(e.target.value) / 100, 'opacity')}
        />
        {opacity}%
      </label>
    </Section>
  )
}

export function ObjectActions({ d }: { d: Drawing }) {
  const { p, ui, c } = useCopy()
  return (
    <div className="action-row object-actions">
      <Button title={p('sendToBack')} onClick={() => d.layer('back')}>
        <ArrowDownToLine />
      </Button>
      <Button title={p('sendBackward')} onClick={() => d.layer('down')}>
        <ArrowDown />
      </Button>
      <Button title={p('bringForward')} onClick={() => d.layer('up')}>
        <ArrowUp />
      </Button>
      <Button title={p('bringToFront')} onClick={() => d.layer('front')}>
        <ArrowUpToLine />
      </Button>
      <Button title={ui.duplicate} onClick={() => d.layer('duplicate')}>
        <CopyPlus />
      </Button>
      <Button
        title={c('delete')}
        className="danger"
        onClick={() => {
          d.layer('delete')
          d.open(null)
        }}
      >
        <Trash2 />
      </Button>
    </div>
  )
}
export default function PropertiesPanel({ d }: { d: Drawing }) {
  const { word, p } = useCopy()
  if (d.item)
    return (
      <>
        {!d.docked && (
          <div className="selection-head">
            <strong>{d.layerName(d.item) || p('selectedElement')}</strong>
            <code>&lt;{d.item.tagName}&gt;</code>
            <Close
              onClick={() => {
                d.select(-1)
                d.open(null)
              }}
            />
          </div>
        )}
        {!d.editable ? (
          <Section title={word('lock')}>
            <Button
              title={word('unlock')}
              className="soft wide"
              onClick={() =>
                d.edit((_, el) => {
                  let lock = el!.closest<SVGGraphicsElement>('[data-locked]')
                  while (lock) {
                    attr(lock, 'data-locked', '')
                    lock = el!.closest('[data-locked]')
                  }
                })
              }
            >
              <LockKeyholeOpen />
              {word('unlock')}
            </Button>
          </Section>
        ) : (
          <>
            <TextSettings d={d} />
            <Geometry d={d} />
            <Appearance d={d} />
            <Section title={p('layerActions')}>
              <ObjectActions d={d} />
              <input
                className="field"
                placeholder={d.layerName(d.item) || word('rename')}
                aria-label={word('rename')}
                value={d.item.dataset.name || ''}
                onChange={(e) => d.property('data-name', e.target.value, 'name')}
              />
            </Section>
          </>
        )}
      </>
    )
  return (
    <>
      <Section title={word('size')} extra={<span className="unit">px</span>}>
        <Dimensions width={d.box.width} height={d.box.height} resize={d.resize} />
        <Transform d={d} />
      </Section>
      <ThemePanel d={d} />
    </>
  )
}
