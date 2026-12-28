'use client'

import { useEffect, useRef, useState } from 'react'
import Editor from 'react-simple-code-editor'
import Prism from 'prismjs'
import toast from 'react-hot-toast'
import {
  AlignLeft,
  Blocks,
  ChevronDown,
  CircleHelp,
  CodeXml,
  Columns2,
  Copy,
  CopyPlus,
  Download,
  Hand,
  Keyboard,
  Layers,
  Palette,
  Pencil,
  Spline,
  FilePlus2,
  Plus,
  Redo2,
  ShieldCheck,
  SlidersHorizontal,
  SquareDashed,
  Trash2,
  Type,
  Undo2,
  Upload,
  WandSparkles,
} from 'lucide-react'
import { formatSvgXml } from '@/utils/svgTools'
import { readSvg, sizeLabel } from '@/utils/svgDom'
import { LanguageSwitch, ThemeSwitch } from '../layout/SiteShell'
import { SvgdoLogo } from '../SvgdoLogo'
import { copyCode, saveSvg } from '../ExportPanel'
import PropertiesPanel, { Optimize } from '../PropertiesPanel'
import { Stage } from './Stage'
import { Assets, Layers as LayerList } from './Assets'
import { Sheets } from './Sheets'
import { Button, Close } from './controls'
import { useCopy } from './copy'
import { useDrawing, type Drawing } from './useDrawing'
import type { EditorPresetMode } from '@/config/toolCatalog'

function ModeSwitch({ d }: { d: Drawing }) {
  const { word, v, c } = useCopy()
  return (
    <div className="segmented mode" role="group" aria-label={c('viewMode')}>
      {(['canvas', 'split', 'code'] as const).map((view, i) => {
        const Icon = [SquareDashed, Columns2, CodeXml][i]
        const title = [word('canvas'), v('toolbar.split'), word('code')][i]
        return (
          <button
            key={view}
            title={title}
            aria-label={title}
            disabled={d.invalid && view === 'canvas'}
            aria-pressed={view === d.view}
            onClick={() => {
              d.setView(view)
              if (d.tool === 'draw') d.setTool('select')
            }}
          >
            <Icon />
            {title}
          </button>
        )
      })}
    </div>
  )
}

function CodePanel({ d }: { d: Drawing }) {
  const { ui, v, c, word } = useCopy()
  const [source, setSource] = useState(d.code)
  const last = useRef(d.code)
  useEffect(() => {
    if (last.current !== d.code) {
      last.current = d.code
      setSource(d.code)
      d.setInvalid(false)
    }
  }, [d.code])
  function input(raw: string) {
    setSource(raw)
    try {
      const clean = readSvg(raw)
      last.current = clean
      d.update(clean, 'code', -1)
    } catch {
      d.setInvalid(true)
    }
  }
  return (
    <section className="code-panel">
      <header>
        <b>{v('code.title')}</b>
        <Button title={ui.beautifyCode} disabled={d.invalid} onClick={() => input(formatSvgXml(d.code))}>
          <AlignLeft />
        </Button>
        <Button title={ui.copySvg} onClick={() => copyCode(source, ui.copied, c('error.copyFailed'))}>
          <Copy />
        </Button>
      </header>
      {d.invalid && (
        <div role="alert" className="syntax-error">
          {v('syntaxError')}
          <button
            onClick={() => {
              setSource(d.code)
              d.setInvalid(false)
            }}
          >
            {word('revert')}
          </button>
        </div>
      )}
      <div className="code-scroll">
        <Editor
          value={source}
          onValueChange={input}
          padding={18}
          textareaId="svg-source"
          highlight={(code) =>
            code.length < 180000
              ? Prism.highlight(code, Prism.languages.markup, 'markup')
              : code.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
          }
          style={{ fontFamily: 'Consolas, monospace', fontSize: d.mobile ? 16 : 14, lineHeight: 1.7 }}
        />
      </div>
    </section>
  )
}

function TopBar({ d }: { d: Drawing }) {
  const { word, c } = useCopy()
  return (
    <header className="topbar">
      <div className="file-group">
        <button
          className="brand-trigger"
          title={word('menu')}
          aria-label={word('menu')}
          onClick={() => d.open('menu')}
        >
          <SvgdoLogo />
          <span className="editor-label">{word('editor')}</span>
          <ChevronDown size={14} />
        </button>
        <i />
        <button className="filename" title={word('rename')} onClick={() => d.open('rename')}>
          <span>{d.name}.svg</span>
          <ChevronDown size={14} />
        </button>
        {d.dirty && <span className="dirty-dot" title={c('leaveWarningTitle')} />}
      </div>
      {!d.mobile && <ModeSwitch d={d} />}
      <div className="top-actions">
        <Button title={c('undo')} disabled={!d.canUndo || d.invalid} onClick={() => d.browse(-1)}>
          <Undo2 />
        </Button>
        <Button title={c('redo')} disabled={!d.canRedo || d.invalid} onClick={() => d.browse(1)}>
          <Redo2 />
        </Button>
        {!d.mobile && <i />}
        <LanguageSwitch />
        {!d.mobile && <ThemeSwitch />}
        <Button title={word('import') + ' SVG'} className="import" onClick={() => d.open('import')}>
          <Upload />
          <span>{word('import')} SVG</span>
        </Button>
        <Button title={c('export')} className="accent" onClick={() => d.open('export')}>
          <Download />
          {c('export')}
        </Button>
      </div>
    </header>
  )
}

function DesktopSides({ d, side }: { d: Drawing; side: 'left' | 'right' }) {
  const { word, v, c, lang } = useCopy()
  const assets = side === 'left'
  return (
    <aside className={'sidebar ' + side}>
      <div className="tabs">
        {assets ? (
          <>
            <button aria-pressed={d.left === 'assets'} onClick={() => d.setLeft('assets')}>
              <Blocks />
              {word('assets')}
            </button>
            <button aria-pressed={d.left === 'layers'} onClick={() => d.setLeft('layers')}>
              <Layers />
              {word('layers')}
            </button>
          </>
        ) : (
          <>
            <button aria-pressed={d.right === 'design'} onClick={() => d.setRight('design')}>
              <SlidersHorizontal />
              {word('design')}
            </button>
            <button aria-pressed={d.right === 'optimize'} onClick={() => d.setRight('optimize')}>
              <WandSparkles />
              {v('optimize.title')}
            </button>
          </>
        )}
      </div>
      {assets && (
        <Button className="new-button" title={word('new')} onClick={() => d.open('new')}>
          <Plus />
          {word('new')}
        </Button>
      )}
      <div className="side-scroll" key={assets ? d.left : d.right + Number(!!d.item)}>
        {assets ? (
          d.left === 'assets' ? (
            <Assets d={d} />
          ) : (
            <LayerList d={d} />
          )
        ) : d.right === 'design' ? (
          <PropertiesPanel d={d} />
        ) : (
          <Optimize d={d} />
        )}
      </div>
      <footer>
        {assets ? (
          <>
            <button onClick={() => d.open('shortcuts')}>
              <Keyboard />
              {word('shortcuts')}
            </button>
            <a href={'/' + lang + '/resources'} target="_blank" rel="noreferrer">
              <CircleHelp />
              {c('nav.help')}
            </a>
          </>
        ) : (
          <>
            <span>
              <ShieldCheck />
              {word('local')}
            </span>
            <span>{sizeLabel(d.code)}</span>
          </>
        )}
      </footer>
    </aside>
  )
}

function MobileDock({ d }: { d: Drawing }) {
  const { word, ui, c, v } = useCopy()
  const draw = d.tool === 'draw'
  return (
    <div className="mobile-dock">
      {d.item ? (
        <div className="mobile-actions">
          <Button title={word('edit')} className="accent" onClick={() => d.open('design')}>
            <SlidersHorizontal />
            {word('edit')}
          </Button>
          {d.item.tagName === 'path' && (
            <Button
              title={word('nodeEdit')}
              disabled={!d.editable}
              active={d.tool === 'nodes'}
              onClick={d.toggleNodes}
            >
              <Spline />
              {word('nodes')}
            </Button>
          )}
          <span>{d.layerName(d.item) || d.item.tagName}</span>
          <Button title={ui.duplicate} disabled={!d.editable} onClick={() => d.layer('duplicate')}>
            <CopyPlus />
          </Button>
          <Button title={c('delete')} disabled={!d.editable} className="danger" onClick={() => d.layer('delete')}>
            <Trash2 />
          </Button>
          <Close onClick={() => d.select(-1)} />
        </div>
      ) : (
        <div className="mobile-actions empty-actions">
          <Button title={word('new')} onClick={() => d.open('new')}>
            <FilePlus2 />
            {word('new')}
          </Button>
          <Button title={v('pasteCode')} onClick={() => d.open('paste')}>
            <CodeXml />
            {v('pasteCode')}
          </Button>
          <Button title={v('library')} onClick={() => d.open('icons')}>
            <Blocks />
            {v('library')}
          </Button>
        </div>
      )}
      <nav>
        <Button title={word('add')} onClick={() => d.open('assets')}>
          <Blocks />
          {word('add')}
        </Button>
        <Button title={ui.shapeText} onClick={() => d.insert(-1)}>
          <Type />
          {ui.shapeText}
        </Button>
        <Button
          title={word('draw')}
          active={draw}
          onClick={() => {
            d.select(-1)
            d.setTool(draw ? 'select' : 'draw')
          }}
        >
          <Pencil />
          {word('draw')}
        </Button>
        <Button title={word('layers')} onClick={() => d.open('layers')}>
          <Layers />
          {word('layers')}
        </Button>
        <Button title={ui.palette} onClick={() => d.open('palette')}>
          <Palette />
          {ui.palette}
        </Button>
        <Button title={word('design')} onClick={() => d.open('design')}>
          <SlidersHorizontal />
          {word('design')}
        </Button>
      </nav>
    </div>
  )
}
export default function SvgEditorFull({ presetMode = 'editor' }: { presetMode?: EditorPresetMode }) {
  const d = useDrawing(presetMode)
  const { word, c, v, ui } = useCopy()
  const input = useRef<HTMLInputElement>(null)
  const dragCount = useRef(0)
  const [dragging, setDragging] = useState(false)
  const browse = () => input.current?.click()
  async function readFile(file?: File) {
    if (!file) return
    try {
      d.load(await file.text(), file.name)
    } catch {
      toast.error(c('error.loadSvgFailed'))
    }
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.isComposing || e.defaultPrevented) return
      const command = e.ctrlKey || e.metaKey
      if (e.key === 'Escape') {
        if (d.panel) d.open(null)
        else if (d.focus) d.setFocus(false)
        else {
          d.setTool('select')
          d.select(-1)
        }
        return
      }
      if ((d.panel && !d.docked) || d.invalid) return
      if (command && e.key.toLowerCase() === 's') {
        e.preventDefault()
        saveSvg(d)
        return
      }
      if ((e.target as Element).matches('input,textarea,select,[contenteditable=true]')) return
      const keys: Record<string, () => void> = command
        ? {
            z: () => d.browse(e.shiftKey ? 1 : -1),
            y: () => d.browse(1),
            d: () => d.layer('duplicate'),
            o: browse,
            i: () => d.open('icons'),
            k: () => d.open('paste'),
            l: () => d.open('url'),
            e: () => d.open('export'),
            c: () => copyCode(d.code, ui.copied, c('error.copyFailed')),
          }
        : {
            a: d.toggleNodes,
            v: () => d.setTool('select'),
            h: () => d.setTool('pan'),
            p: () => {
              d.select(-1)
              d.setTool('draw')
            },
            t: () => d.insert(-1),
            delete: () => d.layer('delete'),
            backspace: () => d.layer('delete'),
          }
      const action = keys[e.key.toLowerCase()]
      if (action && !e.altKey) {
        e.preventDefault()
        action()
      }
      if (d.editable && e.key.startsWith('Arrow')) {
        e.preventDefault()
        const n = e.shiftKey ? 10 : 1
        d.move(
          e.key === 'ArrowLeft' ? -n : e.key === 'ArrowRight' ? n : 0,
          e.key === 'ArrowUp' ? -n : e.key === 'ArrowDown' ? n : 0,
        )
      }
    }
    function paste(e: ClipboardEvent) {
      if (d.panel || d.invalid || (e.target as Element).matches('input,textarea,select,[contenteditable=true]'))
        return
      const value = e.clipboardData?.getData('text/plain')
      if (value?.includes('<svg')) {
        e.preventDefault()
        d.load(value, word('untitled'))
      } else if (e.clipboardData?.files.length) readFile(e.clipboardData.files[0])
    }
    window.addEventListener('keydown', key)
    window.addEventListener('paste', paste)
    return () => {
      window.removeEventListener('keydown', key)
      window.removeEventListener('paste', paste)
    }
  })
  const sides = !d.mobile && !d.focus && d.view === 'canvas'
  return (
    <main
      className={'studio view-' + d.view + (d.focus ? ' focused' : '') + (d.docked ? ' inspecting' : '')}
      onDragOver={(e) => e.preventDefault()}
      onDragEnter={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          dragCount.current++
          setDragging(true)
        }
      }}
      onDragLeave={() => {
        if (--dragCount.current <= 0) {
          setDragging(false)
          dragCount.current = 0
        }
      }}
      onDrop={(e) => {
        e.preventDefault()
        dragCount.current = 0
        setDragging(false)
        readFile(e.dataTransfer.files[0])
      }}
    >
      <input
        type="file"
        ref={input}
        hidden
        accept=".svg,image/svg+xml"
        onChange={(e) => {
          readFile(e.target.files?.[0])
          e.target.value = ''
        }}
      />
      <TopBar d={d} />
      {d.mobile && !d.docked && (
        <div className="mobile-tools">
          <Button
            title={d.tool === 'pan' ? word('select') : word('pan')}
            active={d.tool === 'pan'}
            onClick={() => d.setTool(d.tool === 'pan' ? 'select' : 'pan')}
          >
            <Hand />
          </Button>
          <ModeSwitch d={d} />
          <Button title={v('optimize.title')} onClick={() => d.open('optimize')}>
            <WandSparkles />
          </Button>
        </div>
      )}
      <div className="workbench">
        {sides && <DesktopSides side="left" d={d} />}
        {d.view !== 'code' && <Stage d={d} />}
        {d.view !== 'canvas' && <CodePanel d={d} />}
        {sides && <DesktopSides side="right" d={d} />}
      </div>
      {d.mobile && d.view === 'canvas' && !d.docked && !d.focus && <MobileDock d={d} />}
      {d.panel && <Sheets d={d} browse={browse} png={presetMode === 'export'} />}
      {dragging && (
        <div className="drop-cover">
          <Upload size={48} />
          {word('drop')}
        </div>
      )}
    </main>
  )
}
