import { useState, useRef, useEffect } from 'react'
import { LANGS, lang, setLang } from '../../i18n'

// Selector de idioma: só se ve a bandeira actual; as demais aparecen ao tocala.
export default function LangSelector({ className = '' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const current = LANGS.find(l => l.id === lang) || LANGS[0]

  useEffect(() => {
    if (!open) return
    const close = e => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  return (
    <div ref={ref} className={`relative ${className}`}>
      <button onClick={() => setOpen(o => !o)} aria-label={current.label} title={current.label}
        className="w-9 h-9 rounded-full flex items-center justify-center hover:bg-xogun-surface transition-colors">
        <img src={current.flag} alt="" className="w-6 h-4 rounded-[3px] object-cover shadow ring-1 ring-black/20" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-50 flex flex-col gap-1 p-1.5 rounded-xl bg-xogun-card border border-xogun-border shadow-xl animate-fade-in">
          {LANGS.filter(l => l.id !== current.id).map(l => (
            <button key={l.id} onClick={() => setLang(l.id)} aria-label={l.label} title={l.label}
              className="w-9 h-8 rounded-lg flex items-center justify-center hover:bg-xogun-surface">
              <img src={l.flag} alt="" className="w-6 h-4 rounded-[3px] object-cover shadow ring-1 ring-black/20" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
