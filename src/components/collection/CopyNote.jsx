import { useEffect, useState } from 'react'
import { tx } from '../../i18n'

// Plan 30.1: «Como está a miña copia» (user_games.copy_note, ata 120 letras; copy_note_shared =
// a ve quen cho pide prestado, Plan 30.2). Só para «Teño» / favorito.
export const COPY_NOTE_MAX = 120

// A columna existe se a fila a trae (select *); sen o SQL 26 o bloque non sae
export const hasCopyNoteColumn = entry => !!entry && 'copy_note' in entry

export const cleanCopyNote = text => String(text || '').replace(/\s+/g, ' ').trim().slice(0, COPY_NOTE_MAX) || null

// Nota da copia propia para tarxetas e filas (só se o xogo está na colección como Teño/favorito)
export function copyNoteOf(entry) {
  if (!entry || !['owned', 'favorite'].includes(entry.status)) return null
  return cleanCopyNote(entry.copy_note)
}

// Nota doutra persoa que se pode amosar a quen pide (só se a fixo visible)
export const sharedCopyNote = row => (row?.copy_note_shared ? cleanCopyNote(row.copy_note) : null)

const EXAMPLES = () => [tx("Enfundado"), tx("Falta unha carta"), tx("Edición en inglés"), tx("Caixa estragada")]

export default function CopyNote({ entry, onSave }) {
  const [value, setValue] = useState(entry?.copy_note || '')
  const [saving, setSaving] = useState(false)
  const [focused, setFocused] = useState(false)
  useEffect(() => { setValue(entry?.copy_note || '') }, [entry?.copy_note])
  if (!hasCopyNoteColumn(entry)) return null

  const current = cleanCopyNote(entry.copy_note)
  const shared = !!entry.copy_note_shared

  async function save(updates) {
    setSaving(true)
    await onSave(updates)
    setSaving(false)
  }

  function saveText(text) {
    const next = cleanCopyNote(text)
    setValue(next || '')
    if (next === current) return
    save({ copy_note: next })
  }

  // Engadir un exemplo ao texto (separado por « · »)
  function addExample(ex) {
    const base = cleanCopyNote(value)
    if (base && base.toLowerCase().includes(ex.toLowerCase())) return
    saveText(base ? `${base} · ${ex}` : ex)
  }

  return (
    <form className="rounded-xl bg-xogun-surface border border-xogun-border px-3 py-2 space-y-1.5"
      onSubmit={e => { e.preventDefault(); e.currentTarget.querySelector('input[type="text"]')?.blur() }}>
      <div className="flex items-center gap-2">
        <label htmlFor="copy-note" className="text-[11px] text-xogun-muted flex items-center gap-1 flex-shrink-0">
          <span aria-hidden="true">🧾</span> {tx("A miña copia")}
        </label>
        <input id="copy-note" type="text" className="input flex-1 min-w-0 py-1 text-sm" maxLength={COPY_NOTE_MAX} enterKeyHint="done"
          placeholder={tx("p. ex. falta unha carta")} value={value} disabled={saving} autoComplete="off"
          onChange={e => setValue(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); saveText(value) }} />
        {current && !focused && (
          <button type="button" className="text-[11px] text-xogun-muted hover:text-xogun-red px-1 min-h-[28px]" disabled={saving}
            onClick={() => saveText('')} aria-label={tx("Quitar a nota da copia")}>{tx("Quitar")}</button>
        )}
      </div>
      {(focused || !current) && (
        <div className="flex flex-wrap gap-1" aria-label={tx("Exemplos")}>
          {EXAMPLES().map(ex => (
            <button key={ex} type="button" disabled={saving}
              onMouseDown={e => e.preventDefault()}
              onClick={() => addExample(ex)}
              className="rounded-full border border-xogun-border px-2 py-0.5 min-h-[28px] text-[11px] text-xogun-muted hover:text-xogun-text hover:border-xogun-accent">
              + {ex}
            </button>
          ))}
        </div>
      )}
      {current && (
        <label className="flex items-center gap-2 text-[11px] text-xogun-muted min-h-[28px] cursor-pointer">
          <input type="checkbox" className="accent-xogun-accent w-4 h-4" checked={shared} disabled={saving}
            onChange={e => save({ copy_note_shared: e.target.checked })} />
          {tx("Que a vexa quen mo pida prestado")}
        </label>
      )}
    </form>
  )
}
