'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ASSETS, GROUPS, assetBySymbol, type AssetDef } from '../../lib/assets.ts'

/**
 * The asset picker.
 *
 * A native <select> cannot be styled past its trigger — the option list is drawn
 * by the OS, so on a page set in Shippori Mincho and JetBrains Mono it drops a
 * grey system menu into the middle of the composer. With forty assets it also
 * needs grouping and a filter, neither of which a <select> gives you.
 *
 * So this is a real listbox: combobox trigger, filterable panel, full keyboard
 * handling. It is not a <select> wearing a costume — closing over Escape, moving
 * on the arrows and committing on Enter are the behaviours people already expect
 * from the control it replaces, and losing them would be the actual regression.
 */
export function AssetPicker({ value, onChange }: { value: string; onChange: (symbol: string) => void }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  const current = assetBySymbol(value)

  // Filter on both ticker and name — people reach for "arbitrum" as readily as
  // "ARB", and matching only the symbol makes the field feel broken.
  const matches: AssetDef[] = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return ASSETS
    return ASSETS.filter(
      (a) => a.symbol.toLowerCase().includes(q) || a.name.toLowerCase().includes(q),
    )
  }, [query])

  // Grouped for display, but `matches` stays flat so the arrow keys can walk the
  // list in visual order without caring where the group boundaries fall.
  const grouped = useMemo(
    () =>
      GROUPS.map((g) => ({ ...g, items: matches.filter((a) => a.group === g.key) }))
        .filter((g) => g.items.length > 0),
    [matches],
  )
  const ordered = useMemo(() => grouped.flatMap((g) => g.items), [grouped])

  const close = useCallback(() => {
    setOpen(false)
    setQuery('')
  }, [])

  const commit = useCallback(
    (symbol: string) => {
      onChange(symbol)
      close()
    },
    [onChange, close],
  )

  // Open on the current selection rather than at the top, so the panel appears
  // showing where you already are.
  useEffect(() => {
    if (!open) return
    const i = ordered.findIndex((a) => a.symbol === value)
    setActive(i >= 0 ? i : 0)
    inputRef.current?.focus()
    // Only when the panel opens — re-running on `ordered` would fight the filter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  // Filtering invalidates the old index; anything else lands out of bounds.
  useEffect(() => {
    setActive(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close()
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open, close])

  // Keep the active row in view when the arrows walk past the panel edge.
  useEffect(() => {
    if (!open) return
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: 'nearest' })
  }, [active, open])

  function onKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault()
        setOpen(true)
      }
      return
    }
    switch (e.key) {
      case 'Escape':
        e.preventDefault()
        close()
        break
      case 'ArrowDown':
        e.preventDefault()
        setActive((i) => (ordered.length ? (i + 1) % ordered.length : 0))
        break
      case 'ArrowUp':
        e.preventDefault()
        setActive((i) => (ordered.length ? (i - 1 + ordered.length) % ordered.length : 0))
        break
      case 'Home':
        e.preventDefault()
        setActive(0)
        break
      case 'End':
        e.preventDefault()
        setActive(Math.max(0, ordered.length - 1))
        break
      case 'Enter': {
        e.preventDefault()
        const pick = ordered[active]
        if (pick) commit(pick.symbol)
        break
      }
      case 'Tab':
        close()
        break
    }
  }

  return (
    <div className="apk" ref={rootRef} onKeyDown={onKeyDown}>
      <button
        type="button"
        className={open ? 'apk-trigger open' : 'apk-trigger'}
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Asset: ${current?.name ?? value}`}
      >
        <span className="apk-sym">{value}</span>
        <span className="apk-name">{current?.name}</span>
        <span className="apk-caret" aria-hidden="true" />
      </button>

      {open && (
        <div className="apk-panel">
          <div className="apk-search">
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="filter"
              spellCheck={false}
              autoComplete="off"
              aria-label="Filter assets"
            />
            <span className="apk-count">{matches.length}</span>
          </div>

          <div className="apk-list" ref={listRef} role="listbox" aria-label="Assets" tabIndex={-1}>
            {grouped.map((g) => (
              <div className="apk-group" key={g.key}>
                <div className="apk-group-label">{g.label}</div>
                {g.items.map((a) => {
                  const i = ordered.indexOf(a)
                  return (
                    <div
                      key={a.symbol}
                      role="option"
                      aria-selected={a.symbol === value}
                      data-active={i === active}
                      className={
                        'apk-opt' +
                        (a.symbol === value ? ' sel' : '') +
                        (i === active ? ' act' : '')
                      }
                      onMouseEnter={() => setActive(i)}
                      onClick={() => commit(a.symbol)}
                    >
                      <span className="apk-opt-sym">{a.symbol}</span>
                      <span className="apk-opt-name">{a.name}</span>
                    </div>
                  )
                })}
              </div>
            ))}
            {ordered.length === 0 && <div className="apk-none">nothing matches</div>}
          </div>
        </div>
      )}
    </div>
  )
}
