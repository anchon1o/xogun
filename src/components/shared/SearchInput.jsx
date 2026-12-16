import { useRef } from 'react'
import { Search, X } from 'lucide-react'
import { tx } from '../../i18n'

// Caixa de busca para o móbil: teclado coa tecla «Buscar» (Intro pecha o
// teclado), X dentro para baleirala cun toque e nome para lectores de pantalla.
export default function SearchInput({ value, onChange, placeholder, label, className = '', autoFocus = false }) {
  const ref = useRef(null)
  const text = value || ''

  function clear() {
    onChange('')
    ref.current?.focus()
  }

  return (
    <div className={`relative ${className}`}>
      <Search size={14} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-xogun-muted pointer-events-none" />
      <input ref={ref} type="search" enterKeyHint="search" autoComplete="off" autoCorrect="off" spellCheck={false}
        autoFocus={autoFocus}
        className={`input pl-8 ${text ? 'pr-10' : ''}`}
        placeholder={placeholder} aria-label={label || placeholder}
        value={text} onChange={e => onChange(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() }
          else if (e.key === 'Escape' && text) { e.preventDefault(); e.stopPropagation(); onChange('') }
        }} />
      {text && (
        <button type="button" onClick={clear} aria-label={tx("Baleirar a busca")}
          className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full text-xogun-muted hover:text-xogun-text">
          <X size={15} />
        </button>
      )}
    </div>
  )
}
