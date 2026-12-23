import { useEffect, useState } from 'react'
import { MapPin } from 'lucide-react'
import { tx } from '../../i18n'
import { normalizeText } from '../../hooks/useGames'

// Plan 29.1: «Onde o gardo» (user_games.location, texto libre ata 40 letras)
export const LOCATION_MAX = 40
export const AT_HOME = ['owned', 'favorite']

// A columna existe se a fila a trae (select *); sen o SQL 25 o bloque non sae
export const hasLocationColumn = entry => !!entry && 'location' in entry

export const cleanLocation = text => String(text || '').replace(/\s+/g, ' ').trim().slice(0, LOCATION_MAX) || null

// Ubicacións xa usadas na colección (sen repetir maiúsculas/acentos), as máis usadas primeiro
export function usedLocations(collection) {
  const map = new Map()
  for (const e of collection || []) {
    const loc = cleanLocation(e?.location)
    if (!loc) continue
    const key = normalizeText(loc)
    const cur = map.get(key)
    if (cur) cur.n++
    else map.set(key, { name: loc, n: 1 })
  }
  return [...map.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'gl'))
}

export const sameLocation = (a, b) => !!a && !!b && normalizeText(a) === normalizeText(b)

// Na ficha: campo curto con suxestións (chips) das ubicacións que xa usaches
export default function GameLocation({ entry, collection, onSave }) {
  const [value, setValue] = useState(entry?.location || '')
  const [saving, setSaving] = useState(false)
  const [focused, setFocused] = useState(false)
  useEffect(() => { setValue(entry?.location || '') }, [entry?.location])
  if (!hasLocationColumn(entry)) return null

  const current = cleanLocation(entry.location)
  const suggestions = usedLocations(collection)
    .filter(l => !sameLocation(l.name, value) && (!value.trim() || normalizeText(l.name).includes(normalizeText(value))))
    .slice(0, 6)

  async function save(text) {
    const next = cleanLocation(text)
    setValue(next || '')
    if (next === current) return
    setSaving(true)
    await onSave({ location: next })
    setSaving(false)
  }

  return (
    <form className="rounded-xl bg-xogun-surface border border-xogun-border px-3 py-2 space-y-1.5"
      onSubmit={e => { e.preventDefault(); e.currentTarget.querySelector('input')?.blur() }}>
      <div className="flex items-center gap-2">
        <label htmlFor="game-location" className="text-[11px] text-xogun-muted flex items-center gap-1 flex-shrink-0">
          <MapPin size={12} aria-hidden="true" /> {tx("Onde o gardo")}
        </label>
        <input id="game-location" className="input flex-1 min-w-0 py-1 text-sm" maxLength={LOCATION_MAX} enterKeyHint="done"
          placeholder={tx("p. ex. Andel 2")} value={value} disabled={saving} autoComplete="off"
          onChange={e => setValue(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); save(value) }} />
        {current && !focused && (
          <button type="button" className="text-[11px] text-xogun-muted hover:text-xogun-red px-1 min-h-[28px]" disabled={saving}
            onClick={() => save('')} aria-label={tx("Quitar a ubicación")}>{tx("Quitar")}</button>
        )}
      </div>
      {suggestions.length > 0 && (focused || !current) && (
        <div className="flex flex-wrap gap-1" aria-label={tx("Ubicacións que xa usaches")}>
          {suggestions.map(l => (
            <button key={l.name} type="button" disabled={saving}
              // onMouseDown para que o toque chegue antes do blur do campo
              onMouseDown={e => e.preventDefault()}
              onClick={() => save(l.name)}
              className="rounded-full border border-xogun-border px-2 py-0.5 min-h-[28px] text-[11px] text-xogun-muted hover:text-xogun-text hover:border-xogun-accent">
              📍 {l.name} <span className="opacity-60">({l.n})</span>
            </button>
          ))}
        </div>
      )}
    </form>
  )
}

// Liña discreta nas tarxetas e filas (só na casa e non prestado)
export function locationOf(entry) {
  if (!entry || entry.loaned_to || !AT_HOME.includes(entry.status)) return null
  return cleanLocation(entry.location)
}
