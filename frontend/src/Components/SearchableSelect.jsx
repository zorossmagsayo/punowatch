import { useEffect, useId, useRef, useState } from 'react'

export default function SearchableSelect({ options, value, onChange, placeholder, searchLabel }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef(null)
  const listId = useId()
  const selected = options.find((option) => String(option.value) === String(value))
  const selectedLabel = selected?.label || ''
  const normalizedQuery = query.trim().toLowerCase()
  const matches = options.filter((option) =>
    option.label.toLowerCase().includes(normalizedQuery) || String(option.value) === String(value)
  )

  useEffect(() => {
    if (value) setQuery(selectedLabel)
    else if (!open) setQuery('')
  }, [value, selectedLabel, open])

  useEffect(() => {
    if (!open) return
    function closeOnOutsideClick(event) {
      if (!containerRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [open])

  function choose(option) {
    onChange(String(option.value))
    setQuery(option.label)
    setOpen(false)
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) => Math.min(index + 1, matches.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((index) => Math.max(index - 1, 0))
    } else if (event.key === 'Enter' && open && matches[activeIndex]) {
      event.preventDefault()
      choose(matches[activeIndex])
    } else if (event.key === 'Escape') {
      setOpen(false)
      setQuery(selectedLabel)
    }
  }

  return (
    <div className="searchable-select" ref={containerRef}>
      <input
        type="search"
        role="combobox"
        aria-label={searchLabel}
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && matches[activeIndex] ? `${listId}-option-${activeIndex}` : undefined}
        value={query}
        placeholder={placeholder}
        onFocus={(event) => {
          setOpen(true)
          setActiveIndex(0)
          event.currentTarget.select()
        }}
        onChange={(event) => {
          setQuery(event.target.value)
          setActiveIndex(0)
          setOpen(true)
          onChange('')
        }}
        onKeyDown={handleKeyDown}
      />
      {open && (
        <div className="searchable-options" id={listId} role="listbox" aria-label={searchLabel}>
          {matches.length > 0 ? matches.map((option, index) => (
            <div
              key={option.value}
              id={`${listId}-option-${index}`}
              className={index === activeIndex ? 'searchable-option active' : 'searchable-option'}
              role="option"
              aria-selected={String(option.value) === String(value)}
              onMouseEnter={() => setActiveIndex(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(option)}
            >
              {option.label}
            </div>
          )) : (
            <div className="searchable-empty">No matching options.</div>
          )}
        </div>
      )}
    </div>
  )
}
