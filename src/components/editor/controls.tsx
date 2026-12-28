import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { useCopy } from './copy'

export function Button({
  title,
  children,
  className = '',
  active,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { title: string; active?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      title={title}
      aria-label={title}
      aria-pressed={active}
      className={'control ' + className}
    >
      {children}
    </button>
  )
}

export function NumberBox({
  label,
  value,
  change,
  caption,
  min = -100000,
  max = 100000,
  unit,
  step = 1,
}: {
  label: string
  value: number
  change: (n: number) => void
  caption?: string
  min?: number
  max?: number
  unit?: string
  step?: number
}) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => setDraft(String(value)), [value])
  function finish() {
    const n = Number(draft)
    if (draft.trim() && Number.isFinite(n) && n >= min && n <= max && n !== value) change(n)
    else setDraft(String(value))
  }
  return (
    <label className="number-box" title={label}>
      {caption}
      <input
        aria-label={label}
        type="number"
        inputMode="decimal"
        value={draft}
        min={min}
        max={max}
        step={step}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={finish}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
          if (e.key === 'Escape') setDraft(String(value))
        }}
      />
      {unit}
    </label>
  )
}

export function Color({
  value,
  change,
  label,
  children,
}: {
  value: string
  change: (hex: string) => void
  label: string
  children?: ReactNode
}) {
  return (
    <label className={'swatch' + (!value ? ' empty' : '')} title={label} style={{ backgroundColor: value }}>
      <input aria-label={label} type="color" value={value || '#000000'} onChange={(e) => change(e.target.value)} />
      {children}
    </label>
  )
}

export function Section({ title, extra, children }: { title: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section className="section">
      <h3>
        {title}
        {extra}
      </h3>
      {children}
    </section>
  )
}

export function Close({ onClick }: { onClick: () => void }) {
  const { word } = useCopy()
  return (
    <Button title={word('close')} onClick={onClick}>
      <X />
    </Button>
  )
}
