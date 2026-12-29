'use client'

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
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
  const [menuStyle, setMenuStyle] = useState<CSSProperties | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const listId = useId()
  const active = options.find((o) => o.value === value) || options[0]

  useLayoutEffect(() => {
    if (!open || !rootRef.current) return
    const updatePosition = () => {
      const el = rootRef.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const margin = 10
      const gap = 6
      const width = align === 'stretch' ? Math.min(rect.width, vw - margin * 2) : Math.max(156, rect.width)

      let left = rect.left
      if (align === 'right') left = rect.right - width
      left = Math.max(margin, Math.min(left, vw - width - margin))

      const spaceBelow = vh - rect.bottom - margin - gap
      const spaceAbove = rect.top - margin - gap
      const openUp =
        placement === 'top' ||
        (placement === 'auto' && spaceBelow < Math.min(menuMaxHeight, 210) && spaceAbove > spaceBelow)

      const maxHeight = Math.max(120, Math.min(menuMaxHeight, openUp ? spaceAbove : spaceBelow))
      setMenuStyle({
        position: 'fixed',
        left,
        width: align === 'stretch' ? width : undefined,
        minWidth: align === 'stretch' ? width : 156,
        maxHeight,
        ...(openUp ? { bottom: vh - rect.top + gap } : { top: rect.bottom + gap }),
        zIndex: 120,
      })
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, align, placement, menuMaxHeight])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false)
      }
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
        onClick={() => setOpen((prev) => !prev)}
      >
        {triggerContent ?? (
          <>
            <span
              className="svgdo-select-value"
              style={active?.fontFamily ? { fontFamily: active.fontFamily } : undefined}
            >
              {active?.label}
            </span>
            <ChevronDown size={14} className="svgdo-select-chevron" />
          </>
        )}
      </button>

      {open &&
        menuStyle &&
        typeof document !== 'undefined' &&
        createPortal(
          <ul
            ref={menuRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            className="svgdo-select-menu"
            style={menuStyle}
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
          </ul>,
          document.body,
        )}
    </div>
  )
}
