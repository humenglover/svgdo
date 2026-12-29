'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export interface SelectOption<T extends string = string> {
  value: T
  label: string
  fontFamily?: string
}

interface SelectMenuProps<T extends string = string> {
  value: T
  options: SelectOption<T>[]
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
  triggerContent?: ReactNode
  align?: 'left' | 'right' | 'stretch'
  placement?: 'auto' | 'top' | 'bottom'
  menuMaxHeight?: number
}

export function SelectMenu<T extends string = string>({
  value,
  options,
  onChange,
  ariaLabel,
  className = '',
  triggerContent,
  align = 'left',
  placement = 'auto',
  menuMaxHeight = 260,
}: SelectMenuProps<T>) {
  const [open, setOpen] = useState(false)
  const [openUp, setOpenUp] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const listId = useId()
  const active = options.find((o) => o.value === value) || options[0]

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown, { passive: true })
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  function toggle() {
    if (!open && rootRef.current) {
      if (placement === 'top') setOpenUp(true)
      else if (placement === 'bottom') setOpenUp(false)
      else {
        const rect = rootRef.current.getBoundingClientRect()
        const spaceBelow = window.innerHeight - rect.bottom
        setOpenUp(spaceBelow < Math.min(menuMaxHeight, 220) && rect.top > spaceBelow)
      }
    }
    setOpen((prev) => !prev)
  }

  return (
    <div
      ref={rootRef}
      className={`svgdo-select ${align === 'stretch' ? 'is-stretch' : ''} ${open ? 'is-open' : ''} ${className}`}
    >
      <button
        type="button"
        className="svgdo-select-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={toggle}
      >
        {triggerContent ?? (
          <>
            <span className="svgdo-select-value" style={active?.fontFamily ? { fontFamily: active.fontFamily } : undefined}>
              {active?.label}
            </span>
            <ChevronDown size={14} className="svgdo-select-chevron" />
          </>
        )}
      </button>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={ariaLabel}
          className={`svgdo-select-menu align-${align} ${openUp ? 'open-up' : 'open-down'}`}
          style={{ maxHeight: menuMaxHeight }}
        >
          {options.map((option) => {
            const selected = option.value === value
            return (
              <li key={option.value} role="option" aria-selected={selected}>
                <button
                  type="button"
                  className={`svgdo-select-option ${selected ? 'is-selected' : ''}`}
                  style={option.fontFamily ? { fontFamily: option.fontFamily } : undefined}
                  onClick={() => {
                    onChange(option.value)
                    setOpen(false)
                  }}
                >
                  <span>{option.label}</span>
                  {selected && <Check size={14} className="svgdo-select-check" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
