import { useState } from 'react'
import { History, ChevronDown } from 'lucide-react'
import { daysSince } from '../../hooks/useLoanHistory'
import { tx, locale } from '../../i18n'

function day(d) {
  return d ? new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: '2-digit' }) : '—'
}

function daysBetween(a, b) {
  return Math.max(0, Math.round((new Date(b) - new Date(a)) / 86400000))
}

// Préstamos xa devoltos dun xogo (ficha → columna «A miña copia»)
export default function LoanHistory({ loans }) {
  const [open, setOpen] = useState(false)
  const past = loans.filter(l => l.returned_at)
  if (!past.length) return null
  const shown = open ? past : past.slice(0, 3)

  return (
    <div className="rounded-xl border border-xogun-border px-3 py-2 text-xs">
      <p className="text-xogun-muted flex items-center gap-1.5 mb-1">
        <History size={12} aria-hidden="true" /> {tx("Prestado antes")} · {past.length}
      </p>
      <ul className="space-y-1">
        {shown.map(l => {
          const d = daysBetween(l.loaned_at, l.returned_at)
          return (
            <li key={l.id} className="flex justify-between gap-2">
              <span className="truncate text-xogun-text">{l.loaned_to}</span>
              <span className="text-xogun-muted whitespace-nowrap">
                {day(l.loaned_at)} → {day(l.returned_at)} · {d === 1 ? tx("1 día") : tx("{0} días", d)}
              </span>
            </li>
          )
        })}
      </ul>
      {past.length > 3 && (
        <button onClick={() => setOpen(o => !o)} className="mt-1 text-xogun-accent flex items-center gap-1" aria-expanded={open}>
          {open ? tx("Ver menos") : tx("Ver todos ({0})", past.length)}
          <ChevronDown size={12} className={open ? 'rotate-180' : ''} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}

// Texto «hai N días» para o préstamo actual
export function loanAge(loanedAt) {
  const d = daysSince(loanedAt)
  if (d === 0) return tx("hoxe")
  if (d === 1) return tx("onte")
  return tx("hai {0} días", d)
}
