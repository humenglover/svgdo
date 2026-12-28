import { useEffect, useRef, useState } from 'react'
import {
  ChevronRight,
  CodeXml,
  FilePlus2,
  Keyboard,
  Link2,
  LoaderCircle,
  Shapes,
  Upload,
  WandSparkles,
} from 'lucide-react'
import { SiteLinks } from '../layout/SiteShell'
import PropertiesPanel, { Optimize, TextSettings, ThemePanel } from '../PropertiesPanel'
import { ExportPanel } from '../ExportPanel'
import { loadRemoteSVG } from '@/utils/svgSecurity'
import { canvas } from './templates'
import { Assets, Icons, Layers, ShapesList, TemplateList } from './Assets'
import { Button, Close, NumberBox } from './controls'
import { useCopy } from './copy'
import type { Drawing, Panel } from './useDrawing'

function ImportForm({ d, browse }: { d: Drawing; browse: () => void }) {
  const { word, v, c } = useCopy()
  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const active = useRef(true)
  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
    }
  }, [])
  const url = d.panel === 'url'
  async function load() {
    let code = value.trim()
    if (url) {
      setLoading(true)
      const result = await loadRemoteSVG(code)
      if (!active.current) return
      setLoading(false)
      if (!result.success) {
        setError(c('error.loadSvgFailed'))
        return
      }
      code = result.data!
    }
    if (!d.load(code, url ? value.split('/').pop()?.split('?')[0] || word('untitled') : word('untitled')))
      setError(c('error.invalidSvg'))
  }
  return (
    <div className="form-stack">
      {d.panel === 'import' ? (
        <>
          <button className="upload-zone" onClick={browse}>
            <Upload />
            {d.mobile ? word('open') : word('drop')}
          </button>
          <Button title={v('pasteCode')} className="menu-row" onClick={() => d.open('paste')}>
            <CodeXml />
            {v('pasteCode')}
            <ChevronRight />
          </Button>
          <Button title={word('url')} className="menu-row" onClick={() => d.open('url')}>
            <Link2 />
            {word('url')}
            <ChevronRight />
          </Button>
          <Button title={v('library')} className="menu-row" onClick={() => d.open('icons')}>
            <Shapes />
            {v('library')}
            <ChevronRight />
          </Button>
          <Button title={word('new')} className="menu-row" onClick={() => d.open('new')}>
            <FilePlus2 />
            {word('new')}
            <ChevronRight />
          </Button>
        </>
      ) : (
        <>
          {url ? (
            <input
              className="field"
              type="url"
              value={value}
              autoFocus
              placeholder={v('urlModal.placeholder')}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') load()
              }}
            />
          ) : (
            <textarea
              className="field"
              value={value}
              autoFocus
              placeholder={v('empty.pastePlaceholder')}
              spellCheck={false}
              onChange={(e) => setValue(e.target.value)}
            />
          )}
          {error && (
            <p role="alert" className="danger">
              {error}
            </p>
          )}
          <Button
            title={word('import')}
            className="accent wide"
            disabled={loading || !value.trim()}
            onClick={load}
          >
            {loading ? <LoaderCircle className="animate-spin" /> : <Upload />}
            {word('import')}
          </Button>
        </>
      )}
    </div>
  )
}

function NewFile({ d }: { d: Drawing }) {
  const { word, p } = useCopy()
  const rename = d.panel === 'rename'
  const [name, setName] = useState(rename ? d.name : word('untitled'))
  const [[w, h], setSize] = useState([1200, 840])
  const title = rename ? word('apply') : word('create')
  const clean = name
    .trim()
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\.svg$/i, '')
  return (
    <form
      className="form-stack"
      onSubmit={(e) => {
        e.preventDefault()
        if (!clean) return
        if (rename) {
          d.rename(clean)
          d.open(null)
        } else d.load(canvas(w, h), clean)
      }}
    >
      <label>
        {word('file')}
        <input
          className="field"
          autoFocus={rename}
          maxLength={100}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
      </label>
      {!rename && (
        <>
          <div className="field-row">
            <NumberBox label={p('width')} caption="W" min={1} value={w} change={(v) => setSize([v, h])} />
            <NumberBox label={p('height')} caption="H" min={1} value={h} change={(v) => setSize([w, v])} />
          </div>
          <div className="action-row">
            {[
              [24, 24],
              [512, 512],
              [1080, 1920],
              [1920, 1080],
            ].map(([x, y], i) => (
              <Button key={x} title={x + ' × ' + y} active={x === w && y === h} onClick={() => setSize([x, y])}>
                {['24 px', '512 px', '9:16', '16:9'][i]}
              </Button>
            ))}
          </div>
        </>
      )}
      <Button type="submit" className="accent wide" disabled={!clean} title={title}>
        {title}
      </Button>
    </form>
  )
}

function Shortcuts() {
  const { word, ui, c, v } = useCopy()
  const pairs = [
    [word('open'), 'Ctrl O'],
    [v('pasteCode'), 'Ctrl K'],
    [v('library'), 'Ctrl I'],
    [word('save'), 'Ctrl S'],
    [c('export'), 'Ctrl E'],
    [ui.duplicate, 'Ctrl D'],
    [c('undo'), 'Ctrl Z'],
    [c('redo'), 'Ctrl Y'],
    [word('select'), 'V'],
    [word('nodeEdit'), 'A'],
    [word('pan'), 'H'],
    [word('draw'), 'P'],
    [ui.shapeText, 'T'],
    [v('toolbar.fit'), 'Ctrl 0'],
    [c('delete'), 'Delete'],
  ]
  return (
    <div className="key-list">
      {pairs.map(([label, key]) => (
        <div key={key}>
          {label}
          <kbd>{key}</kbd>
        </div>
      ))}
    </div>
  )
}

export function Sheets({ d, browse, png }: { d: Drawing; browse: () => void; png: boolean }) {
  const { word, ui, c, v } = useCopy()
  const sheet = useRef<HTMLDivElement>(null)
  const start = useRef(0)
  const type = d.panel!
  const titles: Record<Panel, string> = {
    assets: word('add'),
    layers: word('layers'),
    design: d.item ? word('design') : word('canvas'),
    optimize: v('optimize.title'),
    palette: ui.palette,
    new: word('new'),
    import: word('import') + ' SVG',
    paste: v('pasteCodeTitle'),
    url: word('url'),
    icons: v('library'),
    export: c('export'),
    menu: word('menu'),
    shortcuts: word('shortcuts'),
    rename: word('rename'),
    replace: c('warning'),
    templates: word('templates'),
    text: ui.shapeText,
    shapes: word('shapes'),
  }
  useEffect(() => {
    const box = sheet.current!
    const previous = document.activeElement as HTMLElement | null
    if (d.docked) return
    if (!box.contains(previous)) box.focus({ preventScroll: true })
    function trap(e: KeyboardEvent) {
      if (e.key !== 'Tab') return
      const items = Array.from(
        box.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled),select,textarea'),
      )
      const i = items.indexOf(document.activeElement as HTMLElement)
      if (e.shiftKey && i <= 0) {
        e.preventDefault()
        items[items.length - 1]?.focus()
      } else if (!e.shiftKey && i === items.length - 1) {
        e.preventDefault()
        items[0]?.focus()
      }
    }
    document.addEventListener('keydown', trap)
    return () => {
      document.removeEventListener('keydown', trap)
      if (!box.contains(previous)) previous?.focus({ preventScroll: true })
    }
  }, [d.docked])
  const dismiss = () => d.open(null)
  return (
    <div
      className="veil"
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss()
      }}
    >
      <div
        className={'sheet sheet-' + type}
        role={d.docked ? 'region' : 'dialog'}
        aria-modal={d.docked ? undefined : true}
        aria-label={titles[type]}
        tabIndex={-1}
        ref={sheet}
      >
        <header
          onPointerDown={(e) => {
            if ((e.target as Element).closest('button')) return
            start.current = e.clientY
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerUp={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId) && e.clientY - start.current > 50) dismiss()
          }}
        >
          <h2>{titles[type]}</h2>
          <Close onClick={dismiss} />
        </header>
        <div className="sheet-body" key={type}>
          {type === 'menu' && (
            <>
              <div className="site-links">
                <button onClick={() => d.open('new')}>
                  <FilePlus2 />
                  {word('new')}
                </button>
                <button onClick={() => d.open('optimize')}>
                  <WandSparkles />
                  {v('optimize.title')}
                </button>
                <button onClick={() => d.open('shortcuts')}>
                  <Keyboard />
                  {word('shortcuts')}
                </button>
              </div>
              <SiteLinks />
            </>
          )}
          {type === 'shortcuts' && <Shortcuts />}
          {(type === 'import' || type === 'paste' || type === 'url') && <ImportForm d={d} browse={browse} />}
          {(type === 'new' || type === 'rename') && <NewFile d={d} />}
          {type === 'replace' && (
            <div className="form-stack">
              <p>{c('confirmOverwrite')}</p>
              <div className="action-row">
                <Button title={c('cancel')} onClick={dismiss}>
                  {c('cancel')}
                </Button>
                <Button title={c('confirm')} className="accent" onClick={d.confirm}>
                  {c('confirm')}
                </Button>
              </div>
            </div>
          )}
          {type === 'export' && <ExportPanel d={d} png={png} />}
          {type === 'assets' && <Assets d={d} />}
          {type === 'layers' && <Layers d={d} />}
          {type === 'icons' && (
            <div className="form-stack">
              <Icons d={d} />
            </div>
          )}
          {type === 'templates' && (
            <div className="form-stack">
              <TemplateList d={d} />
            </div>
          )}
          {type === 'shapes' && (
            <div className="form-stack">
              <ShapesList d={d} />
            </div>
          )}
          {type === 'text' && <TextSettings d={d} />}
          {type === 'design' && <PropertiesPanel d={d} />}
          {type === 'palette' && <ThemePanel d={d} />}
          {type === 'optimize' && <Optimize d={d} />}
        </div>
      </div>
    </div>
  )
}
