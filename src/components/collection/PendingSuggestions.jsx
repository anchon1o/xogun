// Plan 44.1: aviso na ficha cando hai suxestións de edición pendentes.
// Quen non é admin só ve as súas (RLS) e un aviso de que están por revisar;
// os admins ven todas e apróbanas ou rexéitanas alí mesmo.
import { useEffect, useState, useCallback } from 'react'
import { ChevronDown, ChevronUp, CheckCircle, XCircle, AlertTriangle } from 'lucide-react'
import { tx, locale } from '../../i18n'
import { useCatalogMeta } from '../../hooks/useCatalogMeta'
import { confirmDialog } from '../shared/ConfirmHost'
import {
  SUGGESTIONS_EVENT, fetchGameSuggestions, resolveSuggestion, notifySuggestionAuthor, fieldLabel, valueText,
} from '../../lib/suggestions'

export default function PendingSuggestions({ game, userId, isAdmin, toast, onApplied }) {
  const [items, setItems] = useState([])
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(null) // id | 'all'
  // Plan 45.1: ao rexeitar, motivo opcional (vese no Perfil de quen a mandou)
  const [rejecting, setRejecting] = useState(null) // id
  const [reason, setReason] = useState('')
  const { categories, mechanics } = useCatalogMeta()
  const gameId = game?.id

  const load = useCallback(async () => {
    if (!gameId || !userId) return
    const { data, error } = await fetchGameSuggestions(gameId)
    if (!error) setItems(data)
  }, [gameId, userId])

  useEffect(() => {
    load()
    window.addEventListener(SUGGESTIONS_EVENT, load)
    return () => window.removeEventListener(SUGGESTIONS_EVENT, load)
  }, [load])

  if (!items.length) return null

  const n = items.length

  if (!isAdmin) {
    const fields = [...new Set(items.map(s => fieldLabel(s.field)))].join(', ')
    return (
      <div className="rounded-xl border border-xogun-accent/30 bg-xogun-accent/10 px-3 py-2 text-xs text-xogun-text" role="status">
        <p>📝 {n === 1 ? tx("Enviaches 1 cambio a esta ficha; un admin revisarao.") : tx("Enviaches {0} cambios a esta ficha; un admin revisaraos.", n)}</p>
        <p className="text-xogun-muted mt-0.5 line-clamp-2">{fields}</p>
      </div>
    )
  }

  const meta = { categories, mechanics }

  async function resolve(s, status, reviewNote) {
    setBusy(s.id)
    const { error } = await resolveSuggestion(s, status, userId, { gameName: game.name, reviewNote })
    setBusy(null)
    if (error) return toast?.error(tx("Non se puido gardar"))
    setRejecting(null); setReason('')
    if (status === 'approved') { onApplied?.(s.field, s.new_value); toast?.success(tx("Cambio aplicado: {0}", fieldLabel(s.field))) }
    else toast?.info(tx("Suxestión rexeitada"))
    setItems(list => list.filter(x => x.id !== s.id))
  }

  async function approveAll() {
    if (!(await confirmDialog(tx("Aplicar as {0} suxestións a «{1}»?", n, game.name), { confirmLabel: tx("Aprobar todas") }))) return
    setBusy('all')
    let failed = 0
    const authors = new Set()
    // Na orde en que chegaron: se dúas tocan o mesmo campo, queda a máis nova
    for (const s of items) {
      const { error } = await resolveSuggestion(s, 'approved', userId, { gameName: game.name, notify: false })
      if (error) { failed++; continue }
      onApplied?.(s.field, s.new_value)
      if (s.suggested_by) authors.add(s.suggested_by)
    }
    authors.forEach(a => notifySuggestionAuthor(a, 'approved', game.name, userId, game.id))
    setBusy(null)
    if (failed) toast?.error(tx("Non se puideron aplicar {0}", failed))
    else toast?.success(tx("Ficha ao día"))
    load()
  }

  return (
    <div className="rounded-xl border border-xogun-accent/30 bg-xogun-accent/10 text-xs">
      <button onClick={() => setOpen(o => !o)} aria-expanded={open}
        className="w-full flex items-center gap-2 px-3 py-2.5 text-left">
        <span aria-hidden="true">📝</span>
        <span className="flex-1 text-xogun-text">
          {n === 1 ? tx("Esta ficha ten 1 suxestión pendente") : tx("Esta ficha ten {0} suxestións pendentes", n)}
        </span>
        <span className="text-xogun-accent flex items-center gap-0.5 flex-shrink-0">
          {open ? tx("Pechar") : tx("Revisar")} {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </span>
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2">
          {items.map(s => {
            const known = s.field in game
            const stale = known && JSON.stringify(game[s.field] ?? null) !== JSON.stringify(s.old_value ?? null)
            return (
              <div key={s.id} className="rounded-lg bg-xogun-bg/60 border border-xogun-border p-2.5 space-y-1.5">
                <p className="text-xogun-muted">
                  <b className="text-xogun-accent">{fieldLabel(s.field)}</b>
                  {' · '}{s.profiles?.display_name || tx("Anónimo")}
                  {' · '}{new Date(s.created_at).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}
                </p>
                {s.note && <p className="italic text-xogun-muted">“{s.note}”</p>}
                <p className="text-xogun-muted line-through line-clamp-2 whitespace-pre-line break-words">{valueText(s.old_value, { ...meta, field: s.field })}</p>
                <p className="text-xogun-text line-clamp-4 whitespace-pre-line break-words">→ {valueText(s.new_value, { ...meta, field: s.field })}</p>
                {stale && (
                  <p className="flex items-center gap-1 text-xogun-accent"><AlertTriangle size={12} aria-hidden="true" /> {tx("A ficha cambiou despois desta suxestión")}</p>
                )}
                {rejecting === s.id ? (
                  <div className="space-y-1.5 pt-0.5">
                    <label htmlFor={`reject-${s.id}`} className="text-xogun-muted">{tx("Por que? (opcional; verao quen a mandou)")}</label>
                    <input id={`reject-${s.id}`} className="input text-xs py-1.5" value={reason} maxLength={300} autoFocus
                      enterKeyHint="send" placeholder={tx("Ex.: O ano correcto é o da primeira edición")}
                      onChange={e => setReason(e.target.value)}
                      onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); resolve(s, 'rejected', reason) } }} />
                    <div className="flex gap-2">
                      <button onClick={() => resolve(s, 'rejected', reason)} disabled={!!busy}
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-xogun-red/30 text-xogun-red hover:bg-xogun-red/10 disabled:opacity-50">
                        <XCircle size={13} /> {tx("Rexeitar")}
                      </button>
                      <button onClick={() => { setRejecting(null); setReason('') }} disabled={!!busy} className="px-3 py-1.5 rounded-lg text-xogun-muted hover:text-xogun-text">
                        {tx("Cancelar")}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2 pt-0.5">
                    <button onClick={() => resolve(s, 'approved')} disabled={!!busy}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-green-500/30 text-green-400 hover:bg-green-500/10 disabled:opacity-50">
                      <CheckCircle size={13} /> {tx("Aprobar")}
                    </button>
                    <button onClick={() => { setRejecting(s.id); setReason('') }} disabled={!!busy}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-xogun-red/30 text-xogun-red hover:bg-xogun-red/10 disabled:opacity-50">
                      <XCircle size={13} /> {tx("Rexeitar")}
                    </button>
                  </div>
                )}
              </div>
            )
          })}
          {n > 1 && (
            <button onClick={approveAll} disabled={!!busy} className="btn-secondary text-xs w-full disabled:opacity-50">
              {busy === 'all' ? tx("Aplicando…") : tx("Aprobar todas ({0})", n)}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
