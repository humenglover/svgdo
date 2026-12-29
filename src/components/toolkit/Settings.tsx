import { type CSSProperties, useEffect, useState } from 'react'
import { LockKeyhole, LockKeyholeOpen, Shuffle, ArrowRight } from 'lucide-react'
import { palettes } from '@/utils/svgDom'
import { SelectMenu } from '../ui/SelectMenu'
import { schemes, type Options } from './generate'
import { tools, type Translate, type Slug } from './words'
import type { Asset } from './process'

type Change = (patch: Partial<Options>) => void
export function Tabs({
  options,
  value,
  select,
}: {
  options: string[]
  value: number
  select: (i: number) => void
}) {
  return (
    <div className="kit-options">
      {options.map((label, i) => (
        <button key={label} aria-pressed={i === value} onClick={() => select(i)}>
          {label}
        </button>
      ))}
    </div>
  )
}
function NumberField({
  title,
  value,
  onChange,
  max = 16384,
}: {
  title: string
  value: number
  onChange: (n: number) => void
  max?: number
}) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])
  return (
    <label className="kit-num">
      <small>{title}</small>
      <input
        type="number"
        aria-label={title}
        inputMode="numeric"
        value={draft}
        min="1"
        max={max}
        onChange={(e) => {
          setDraft(e.target.value)
          const n = Number(e.target.value)
          if (n >= 1 && n <= max && Number.isInteger(n)) onChange(n)
        }}
        onBlur={() => setDraft(String(value))}
      />
    </label>
  )
}
function Color({ color, label, change }: { color: string; label: string; change: (hex: string) => void }) {
  const [hex, setHex] = useState(color)
  useEffect(() => setHex(color), [color])
  return (
    <div className="kit-color">
      <input type="color" aria-label={label} value={color} onChange={(e) => change(e.target.value)} />
      <input
        aria-label={label + ' HEX'}
        type="text"
        value={hex}
        maxLength={7}
        onChange={(e) => {
          const s = e.target.value
          setHex(s)
          if (/^#?[\da-f]{6}$/i.test(s)) change('#' + s.replace('#', ''))
        }}
        onBlur={() => setHex(color)}
      />
    </div>
  )
}
export function Settings({
  slug,
  o,
  set,
  t,
  file,
  colors,
}: {
  slug: Slug
  o: Options
  set: Change
  t: Translate
  file?: Asset
  colors: string[]
}) {
  const is = (...list: Slug[]) => list.includes(slug)
  const size = (w: number, h: number) => set({ w, h })
  const resize = is('svg-resizer')
  const qr = is('svg-qr-code')
  const bg = !qr && o.transparent
  const ratio = resize && file ? file.w / file.h : o.w / o.h
  const dims = (
    <div className="kit-dimensions">
      <NumberField
        value={o.w}
        title={t('width')}
        onChange={(w) => size(w, resize && o.locked ? Math.max(1, Math.round(w / ratio)) : qr ? w : o.h)}
      />
      {resize ? (
        <button
          title={t('lock')}
          aria-label={t('lock')}
          aria-pressed={o.locked}
          onClick={() => set({ locked: !o.locked, h: !o.locked ? Math.max(1, Math.round(o.w / ratio)) : o.h })}
        >
          {o.locked ? <LockKeyhole /> : <LockKeyholeOpen />}
        </button>
      ) : (
        <span>×</span>
      )}
      <NumberField
        value={o.h}
        title={t('height')}
        onChange={(h) => size(resize && o.locked ? Math.max(1, Math.round(h * ratio)) : qr ? h : o.w, h)}
      />
    </div>
  )
  function range(key: keyof Options, title: string, min: number, max: number, step = 1, unit = '') {
    return (
      <label className="kit-range">
        <span>
          {title}
          <b>
            {o[key] as number}
            {unit}
          </b>
        </span>
        <input
          type="range"
          style={{ '--position': 100 * ((Number(o[key]) - min) / (max - min)) + '%' } as CSSProperties}
          aria-label={title}
          value={o[key] as number}
          min={min}
          max={max}
          step={step}
          onChange={(e) => set({ [key]: Number(e.target.value) })}
        />
      </label>
    )
  }
  function check(key: keyof Options, title: string) {
    return (
      <label className="kit-check">
        <input type="checkbox" checked={!!o[key]} onChange={() => set({ [key]: !o[key] })} />
        {title}
      </label>
    )
  }
  function paints(keys: ('a' | 'b' | 'c' | 'bg')[]) {
    return (
      <div className="kit-paints">
        {keys.map((k) => (
          <Color
            key={k}
            label={k === 'bg' ? t('background') : t('color') + ' ' + k.toUpperCase()}
            color={o[k]}
            change={(c) => set({ [k]: c })}
          />
        ))}
      </div>
    )
  }
  const swatches = (list: string[][]) => (
    <div className="kit-palettes">
      {list.map((palette, i) => (
        <button
          key={i}
          title={t('palettes') + ' ' + (i + 1)}
          aria-label={t('palettes') + ' ' + (i + 1)}
          aria-pressed={o.palette === i}
          onClick={() =>
            set({ palette: i, a: palette[0], b: palette[3], c: palette[2], bg: palette[4], replace: {} })
          }
        >
          {palette.map((c) => (
            <i key={c} style={{ background: c }} />
          ))}
        </button>
      ))}
    </div>
  )
  const paper = (
    <>
      {check('transparent', t('transparent'))}
      {!bg && paints(['bg'])}
    </>
  )
  const variant = (options: string[]) => (
    <Tabs options={options} value={o.variant} select={(variant) => set({ variant })} />
  )
  if (is('svg-to-png')) {
    const formats = ['png', 'webp', 'jpeg']
    return (
      <>
        <b>{t('format')}</b>
        <Tabs
          options={formats.map((f) => f.toUpperCase())}
          value={formats.indexOf(o.format)}
          select={(i) => set({ format: formats[i] })}
        />
        <b>{t('scale')}</b>
        <Tabs options={['1×', '2×', '3×', '4×']} value={o.scale - 1} select={(i) => set({ scale: i + 1 })} />
        {o.format !== 'png' && range('quality', t('quality'), 10, 100, 1, '%')}
        {o.format === 'jpeg' ? (
          <>
            <b>{t('background')}</b>
            {paints(['bg'])}
          </>
        ) : (
          paper
        )}
      </>
    )
  }
  if (resize)
    return (
      <>
        {dims}
        {!o.locked && variant([t('contain'), t('cover'), t('stretch')])}
        <div className="kit-quick">
          {[24, 64, 128, 512, 1024, 1920].map((w) => (
            <button key={w} onClick={() => size(w, o.locked ? Math.max(1, Math.round(w / ratio)) : w)}>
              {w}px
            </button>
          ))}
        </div>
      </>
    )
  if (is('svg-optimizer'))
    return (
      <Tabs
        options={[t('safe'), t('strong')]}
        value={Number(o.mode === 'aggressive')}
        select={(i) => set({ mode: i ? 'aggressive' : 'safe' })}
      />
    )
  if (is('svg-color-changer'))
    return (
      <>
        <b>{t('palettes')}</b>
        {swatches(palettes)}
        <b>
          {t('colors')} · {colors.length}
        </b>
        <div className="kit-map">
          {!colors.length && <p>{t('none')}</p>}
          {colors.map((c) => (
            <div key={c}>
              <span style={{ background: c }} />
              {c}
              <ArrowRight size={14} />
              <Color
                label={c}
                color={o.replace[c] || c}
                change={(hex) => set({ replace: { ...o.replace, [c]: hex } })}
              />
            </div>
          ))}
        </div>
      </>
    )
  if (is('svg-icons'))
    return (
      <>
        {range('size', t('size'), 12, 512, 1, 'px')}
        {check('mono', t('mono'))}
        {o.mono && paints(['a'])}
      </>
    )
  if (is('svg-sprite'))
    return (
      <label>
        {t('prefix')}
        <input
          className="kit-input"
          value={o.prefix}
          maxLength={40}
          onChange={(e) => set({ prefix: e.target.value.replace(/[^a-zA-Z0-9_-]/g, '') })}
        />
      </label>
    )
  if (is('image-to-svg'))
    return (
      <>
        {range('threshold', t('threshold'), 0, 255)}
        {range('detail', t('detail'), 80, 760, 20, 'px')}
        {check('invert', t('invert'))}
        {paints(['a'])}
        {paper}
      </>
    )
  if (is('svg-viewer', 'svg-to-code')) return null
  return (
    <>
      {(qr || is('svg-text-path')) && (
        <label>
          {t(qr ? 'qr' : 'content')}
          <textarea
            className="kit-input"
            rows={qr ? 3 : 2}
            value={o.text}
            maxLength={qr ? 1000 : 250}
            onChange={(e) => set({ text: e.target.value })}
          />
        </label>
      )}
      {qr && (
        <>
          <b>{t('correction')}</b>
          <Tabs
            options={['L', 'M', 'Q', 'H']}
            value={'LMQH'.indexOf(o.ecc)}
            select={(i) => set({ ecc: 'LMQH'[i] as Options['ecc'] })}
          />
          {range('margin', t('margin'), 4, 16)}
          {paints(['a', 'bg'])}
        </>
      )}
      {is('svg-text-path') && (
        <>
          {variant([t('arc'), t('wave')])}
          {check('positionGlyphs', t('positionGlyphs'))}
          <SelectMenu
            ariaLabel={t('fontFamily')}
            align="stretch"
            value={o.font}
            className="kit-select-field"
            options={['Georgia', 'Arial', 'Microsoft YaHei', 'KaiTi', 'Verdana', 'Impact', 'monospace'].map(
              (f) => ({ value: f, label: f, fontFamily: f }),
            )}
            onChange={(font) => set({ font })}
          />
          {range('amount', t('bend'), -230, 230)}
          {range('fontSize', t('fontSize'), 12, 220, 1, 'px')}
          {range('tracking', t('spacing'), -8, 40, 1, 'px')}
        </>
      )}
      {is('svg-wave-generator') && (
        <>
          {range('amount', t('amplitude'), 0, 175)}
          {range('count', t('peaks'), 1, 8)}
          {range('layers', t('layers'), 1, 12)}
        </>
      )}
      {is('svg-blob-generator') && (
        <>
          {range('count', t('points'), 4, 24)}
          {range('amount', t('variation'), 0, 200)}
          <NumberField title={t('seed')} value={o.seed} max={99999} onChange={(seed) => set({ seed })} />
        </>
      )}
      {is('svg-blob-generator', 'svg-wave-generator') && (
        <button className="kit-btn" onClick={() => set({ seed: 1 + Math.floor(Math.random() * 99998) })}>
          <Shuffle />
          {t('random')}
        </button>
      )}
      {is('svg-pattern-generator') && (
        <>
          {variant(['●', '◆', '✚', '✿'])}
          {range('spacing', t('spacing'), 8, 220, 1, 'px')}
          {range('size', t('size'), 5, 42)}
          {range('angle', t('angle'), 0, 180, 1, '°')}
        </>
      )}
      {is('svg-gradient-generator') && (
        <>
          {variant([t('linear'), t('radial')])}
          {o.variant ? (
            <>
              {range('position', 'X', 0, 100, 1, '%')}
              {range('centerY', 'Y', 0, 100, 1, '%')}
            </>
          ) : (
            range('angle', t('angle'), 0, 360, 1, '°')
          )}
          {check('middle', t('middle'))}
          {o.middle && !o.variant && range('position', t('position'), 1, 99, 1, '%')}
        </>
      )}
      {!qr && tools[slug].group === 'create' && (
        <>
          {swatches(schemes)}
          {paints(
            is('svg-blob-generator', 'svg-gradient-generator') && o.middle
              ? ['a', 'c', 'b']
              : is('svg-text-path', 'svg-pattern-generator')
                ? ['a']
                : ['a', 'b'],
          )}
          {!is('svg-gradient-generator') && paper}
        </>
      )}
      {dims}
    </>
  )
}
