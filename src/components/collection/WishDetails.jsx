import { useEffect, useState } from 'react'
import { tx, locale } from '../../i18n'

// Plan 24.1: «Quero ter» con prioridade e prezo orientativo (user_games.wish_priority / wish_price)
export const WISH_PRIORITIES = [
  { id: 1, emoji: '🔥', label: tx("Moitas ganas") },
  { id: 2, emoji: '🙂', label: tx("Algún día") },
  { id: 3, emoji: '🏷️', label: tx("Se aparece barato") },
]

export const wishPriority = id => WISH_PRIORITIES.find(p => p.id === Number(id)) || null

export function formatPrice(value) {
  const n = Number(value)
  if (value == null || value === '' || !Number.isFinite(n)) return ''
  try {
    return n.toLocaleString(locale, { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 })
  } catch { return `${n} €` }
}

// A columna existe se a fila a trae (select *); sen o SQL 22 o bloque non sae
export const hasWishColumns = entry => !!entry && 'wish_priority' in entry

function parsePrice(text) {
  const clean = String(text).replace(/[^\d.,]/g, '').replace(',', '.')
  if (!clean) return null
  const n = Math.round(parseFloat(clean) * 100) / 100
  return Number.isFinite(n) && n >= 0 && n < 100000 ? n : undefined
}

// Na ficha: prioridade (tocar outra vez quítaa) e prezo (gárdase ao saír do campo ou con Intro)
export default function WishDetails({ entry, onSave }) {
  const [price, setPrice] = useState(entry?.wish_price ?? '')
  const [saving, setSaving] = useState(false)
  useEffect(() => { setPrice(entry?.wish_price ?? '') }, [entry?.wish_price])
  if (!hasWishColumns(entry)) return null

  async function save(updates) {
    setSaving(true)
    await onSave(updates)
    setSaving(false)
  }

  function savePrice() {
    const value = parsePrice(price)
    if (value === undefined) { setPrice(entry.wish_price ?? ''); return }
    if (value === (entry.wish_price == null ? null : Number(entry.wish_price))) return
    save({ wish_price: value })
  }

  return (
    <div className="rounded-xl bg-xogun-surface border border-xogun-border p-2.5 space-y-2">
      <p className="text-[11px] text-xogun-muted" id="wish-priority-label">⭐ {tx("Canto o queres?")}</p>
      <div className="grid grid-cols-3 gap-1" role="group" aria-labelledby="wish-priority-label">
        {WISH_PRIORITIES.map(p => {
          const on = entry.wish_priority === p.id
          return (
            <button key={p.id} type="button" disabled={saving} aria-pressed={on}
              onClick={() => save({ wish_priority: on ? null : p.id })}
              className={`rounded-lg px-1 py-1.5 min-h-[40px] text-[11px] leading-tight flex flex-col items-center justify-center gap-0.5 border transition-colors ${on ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-text' : 'border-transparent text-xogun-muted hover:text-xogun-text'}`}>
              <span className="text-sm leading-none" aria-hidden="true">{p.emoji}</span>{p.label}
            </button>
          )
        })}
      </div>
      <form className="flex items-center gap-2" onSubmit={e => { e.preventDefault(); e.currentTarget.querySelector('input')?.blur() }}>
        <label htmlFor="wish-price" className="text-[11px] text-xogun-muted flex-1">{tx("Prezo orientativo")}</label>
        <div className="relative">
          <input id="wish-price" className="input w-24 py-1 pr-6 text-sm text-right" inputMode="decimal" enterKeyHint="done"
            placeholder="—" maxLength={9} value={price} onChange={e => setPrice(e.target.value)} onBlur={savePrice} />
          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-xogun-muted pointer-events-none" aria-hidden="true">€</span>
        </div>
      </form>
    </div>
  )
}

// Na lista «Quero ter»: resumo por prioridade e suma dos prezos
export function WishlistSummary({ entries }) {
  if (!entries.length || !entries.some(hasWishColumns)) return null
  const counts = WISH_PRIORITIES.map(p => ({ ...p, n: entries.filter(e => e.wish_priority === p.id).length })).filter(p => p.n)
  const priced = entries.filter(e => e.wish_price != null)
  const total = priced.reduce((s, e) => s + Number(e.wish_price || 0), 0)
  return (
    <div className="mb-4 rounded-xl border border-xogun-accent/30 bg-xogun-accent/10 px-3 py-2 text-xs space-y-1">
      <p>
        {counts.length
          ? counts.map(p => <span key={p.id} className="mr-3 whitespace-nowrap">{p.emoji} {p.label}: <b>{p.n}</b></span>)
          : tx("Abre un xogo para dicir canto o queres e o seu prezo.")}
      </p>
      {priced.length > 0 && (
        <p className="text-xogun-muted">
          {priced.length === entries.length
            ? tx("Todo xunto: uns {0}", formatPrice(total))
            : tx("Uns {0} os {1} que teñen prezo", formatPrice(total), priced.length)}
        </p>
      )}
    </div>
  )
}

// Marca pequena na tarxeta (prioridade e prezo)
export function WishBadge({ entry }) {
  const p = wishPriority(entry?.wish_priority)
  const price = formatPrice(entry?.wish_price)
  if (!p && !price) return null
  return (
    <span className="absolute bottom-1.5 left-1.5 z-[5] pointer-events-none rounded-full bg-black/70 text-white text-[10px] leading-none px-1.5 py-1 flex items-center gap-1"
      title={[p?.label, price].filter(Boolean).join(' · ')}>
      <span aria-hidden="true" className="flex items-center gap-1">{p && <span>{p.emoji}</span>}{price && <span>{price}</span>}</span>
      <span className="sr-only">{[p?.label, price].filter(Boolean).join(' · ')}</span>
    </span>
  )
}
