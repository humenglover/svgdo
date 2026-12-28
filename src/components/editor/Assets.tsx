import { useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Group,
  LockKeyhole,
  LockKeyholeOpen,
  Plus,
  Search,
  Type,
  VectorSquare,
} from 'lucide-react'
import toast from 'react-hot-toast'
import { attr, nodes, shapes } from '@/utils/svgDom'
import { Button, Section } from './controls'
import { thumbnails, templates } from './templates'
import { useCopy } from './copy'
import type { Drawing } from './useDrawing'
import iconIndex from '../../../public/icons/_index.json'

const common = [
  'logo',
  'smile',
  'zap',
  'envelope',
  'user',
  'film',
  'database',
  'edit',
  'apple-fruit',
  'blueberries',
  'boat-left-2',
]
const icons = Array.from(new Set([...common, ...iconIndex.map((i) => i.name)]))
const keywords = [
  '蜂鸟 标志 svgdo hummingbird ハチドリ 벌새 colibrí',
  '笑脸 开心 表情',
  '闪电',
  '信封 邮件',
  '用户 人物',
  '电影 视频',
  '数据库',
  '编辑 画笔',
  '苹果 水果',
  '蓝莓 水果',
  '船 航海',
]

export function TemplateList({ d }: { d: Drawing }) {
  return (
    <div className="templates">
      {templates.map((code, i) => (
        <Button
          key={i}
          title={d.names[i]}
          active={d.file.template === i}
          onClick={() => d.load(code, d.names[i], i)}
        >
          <img src={thumbnails[i]} alt={d.names[i]} draggable={false} />
        </Button>
      ))}
    </div>
  )
}

export function ShapesList({ d }: { d: Drawing }) {
  const { word } = useCopy()
  const labels = word('shapeNames').split('|')
  return (
    <div className="mini-grid shapes">
      {shapes.map((path, i) => (
        <Button key={path} title={labels[i]} onClick={() => d.insert(i)}>
          <svg
            viewBox="0 0 24 24"
            fill={i === 8 ? 'none' : 'currentColor'}
            stroke={i === 8 ? 'currentColor' : 'none'}
            strokeWidth="2.6"
          >
            <path d={path} />
          </svg>
        </Button>
      ))}
    </div>
  )
}

export function Icons({ d, small = false }: { d: Drawing; small?: boolean }) {
  const { c, v, word } = useCopy()
  const [query, setQuery] = useState('')
  const [limit, setLimit] = useState(60)
  const matches = small
    ? common.slice(0, 10)
    : icons.filter((name, i) => (name + ' ' + (keywords[i] || '')).includes(query.toLowerCase().trim()))
  async function load(name: string) {
    if (name === 'logo') {
      d.load(templates[0], d.names[0], 0)
      return
    }
    try {
      const res = await fetch('/icons/svg/' + name + '.svg')
      if (!res.ok) throw Error()
      const source = await res.text()
      d.load(source.replaceAll('currentColor', '#182118'), name)
    } catch {
      toast.error(c('error.loadIconFailed'))
    }
  }
  return (
    <>
      {!small && (
        <label className="icon-search">
          <Search />
          <input
            type="search"
            placeholder={v('libraryModal.search')}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setLimit(60)
            }}
          />
        </label>
      )}
      <div className="mini-grid icon-grid">
        {matches.slice(0, limit).map((name) => (
          <Button key={name} title={name} onClick={() => load(name)}>
            <img alt={name} src={'/icons/svg/' + name + '.svg'} loading="lazy" />
          </Button>
        ))}
      </div>
      {!matches.length && <p className="muted">{word('noIcons')}</p>}
      {matches.length > limit && (
        <Button title={v('libraryModal.loadMore')} className="soft wide" onClick={() => setLimit(limit + 60)}>
          {v('libraryModal.loadMore')}
        </Button>
      )}
    </>
  )
}
export function Assets({ d }: { d: Drawing }) {
  const { word, v } = useCopy()
  return (
    <>
      <Section title={word('shapes')}>
        <ShapesList d={d} />
      </Section>
      <Section
        title={word('templates')}
        extra={
          <button onClick={() => d.open('templates')}>
            {word('more')}
            <ChevronRight />
          </button>
        }
      >
        <TemplateList d={d} />
      </Section>
      <Section
        title={word('icons')}
        extra={
          <button onClick={() => d.open('icons')}>
            {v('library')}
            <ChevronRight />
          </button>
        }
      >
        <Icons d={d} small />
      </Section>
    </>
  )
}

export function Layers({ d }: { d: Drawing }) {
  const { word, ui } = useCopy()
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const lookup = new Map(d.elements.map((el, i) => [el, i]))
  const groups = new Map<number, number[]>()
  d.elements.forEach((el, i) => {
    const group = lookup.get(el.parentNode as SVGGraphicsElement) ?? -1
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group)!.unshift(i)
  })
  const labels: Record<string, string> = {
    g: word('group'),
    rect: ui.shapeRect,
    circle: ui.shapeCircle,
    line: ui.shapeLine,
    text: ui.shapeText,
    path: word('path'),
  }
  function toggle(i: number, lock: boolean) {
    d.edit((root) => {
      const el = nodes(root)[i]
      if (lock) attr(el, 'data-locked', el.dataset.locked ? '' : 'true')
      else attr(el, 'display', el.getAttribute('display') === 'none' || el.style.display === 'none' ? '' : 'none')
    })
  }
  function rows(parent: number, depth: number): React.ReactNode {
    return groups.get(parent)?.map((i) => {
      const el = d.elements[i],
        isGroup = groups.has(i),
        isOpen = expanded.has(i)
      const Icon = isGroup ? Group : el.tagName === 'text' ? Type : VectorSquare
      const label = d.layerName(el) || (labels[el.tagName] || el.tagName) + ' ' + (i + 1)
      const hidden = el.getAttribute('display') === 'none' || el.style.display === 'none'
      return (
        <div key={i}>
          <div
            className={'layer-row ' + (d.selection === i ? 'current' : '')}
            style={{ paddingLeft: Math.min(35, depth * 12) }}
          >
            {isGroup ? (
              <Button
                title={label}
                onClick={() => {
                  const next = new Set(expanded)
                  if (isOpen) next.delete(i)
                  else next.add(i)
                  setExpanded(next)
                }}
              >
                {isOpen ? <ChevronDown /> : <ChevronRight />}
              </Button>
            ) : (
              <span className="indent" />
            )}
            <button
              className="layer-name"
              title={label}
              onClick={() => {
                d.select(i)
                if (d.mobile) d.open(null)
              }}
            >
              {el.localName === 'path' && el.getAttribute('fill')?.startsWith('#') ? (
                <span className="layer-thumb" style={{ background: el.getAttribute('fill')! }} />
              ) : (
                <Icon />
              )}
              <span>{label}</span>
            </button>
            <Button
              className={d.locked(el) ? '' : 'unlocked'}
              title={d.locked(el) ? word('unlock') : word('lock')}
              disabled={d.locked(el.parentElement || undefined)}
              onClick={() => toggle(i, true)}
            >
              {d.locked(el) ? <LockKeyhole /> : <LockKeyholeOpen />}
            </Button>
            <Button title={hidden ? word('show') : word('hide')} onClick={() => toggle(i, false)}>
              {hidden ? <EyeOff /> : <Eye />}
            </Button>
          </div>
          {isOpen && rows(i, depth + 1)}
        </div>
      )
    })
  }
  return (
    <div className="layers">
      {rows(-1, 0) || <p className="muted">{word('noLayers')}</p>}
      <Button
        title={word('add')}
        className="wide soft"
        onClick={() => (d.mobile ? d.open('assets') : d.setLeft('assets'))}
      >
        <Plus />
        {word('add')}
      </Button>
    </div>
  )
}
