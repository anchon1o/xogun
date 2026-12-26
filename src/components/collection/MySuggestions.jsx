// Plan 45.1: Perfil → «Os meus cambios ás fichas»: as suxestións que mandei, co estado
// (pendente, aprobada, rexeitada) e o motivo de quen a revisou. Tocar o xogo abre a ficha.
import { useEffect, useState, useCallback } from 'react'
import { ChevronRight } from 'lucide-react'
import { tx, locale } from '../../i18n'
import { useCatalogMeta } from '../../hooks/useCatalogMeta'
import { SUGGESTIONS_EVENT, fetchMySuggestions, fieldLabel, valueText } from '../../lib/suggestions'
import GameDetail from './GameDetail'

const STATUS = {
  pending:  { emoji: '⏳', label: () => tx("Pendente"), cls: 'text-xogun-accent border-xogun-accent/40' },
  approved: { emoji: '✅', label: () => tx("Aprobada"), cls: 'text-green-400 border-green-500/40' },
  rejected: { emoji: '✖️', label: () => tx("Rexeitada"), cls: 'text-xogun-red border-xogun-red/40' },
}
const STEP = 5

function fmtDate(d) {
  return d ? new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'short' }) : ''
}

export default function MySuggestions({ userId }) {
  const [items, setItems] = useState(null)
  const [filter, setFilter] = useState('all')
  const [shown, setShown] = useState(STEP)
  const [detail, setDetail] = useState(null)
  const { categories, mechanics } = useCatalogMeta()

  const load = useCallback(async () => {
    if (!userId) return
    const { data, error } = await fetchMySuggestions(userId)
    setItems(error ? [] : data)
  }, [userId])

  useEffect(() => {
    load()
    window.addEventListener(SUGGESTIONS_EVENT, load)
    return () => window.removeEventListener(SUGGESTIONS_EVENT, load)
  }, [load])

  if (!items?.length) return null

  const counts = items.reduce((acc, s) => { acc[s.status] = (acc[s.status] || 0) + 1; return acc }, {})
  const list = filter === 'all' ? items : items.filter(s => s.status === filter)
  const visible = list.length - shown === 1 ? list : list.slice(0, shown)
  const meta = { categories, mechanics }
  const chips = [['all', tx("Todos"), items.length], ...['pending', 'approved', 'rejected']
    .filter(k => counts[k]).map(k => [k, `${STATUS[k].emoji} ${STATUS[k].label()}`, counts[k]])]

  return (
    <div className="card space-y-3">
      <div>
        <h3 className="font-display text-sm text-xogun-accent">{tx("Os meus cambios ás fichas")}</h3>
        <p className="text-xogun-muted text-xs mt-0.5">
          {tx("Os cambios que suxeriches nas fichas dos xogos e o que dixo quen os revisou.")}
        </p>
      </div>

      {chips.length > 2 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={tx("Filtrar por estado")}>
          {chips.map(([k, label, n]) => (
            <button key={k} onClick={() => { setFilter(k); setShown(STEP) }} aria-pressed={filter === k}
              className={`px-2.5 py-1.5 rounded-full text-xs border transition-colors ${filter === k
                ? 'border-xogun-accent bg-xogun-accent/10 text-xogun-accent'
                : 'border-xogun-border text-xogun-muted hover:text-xogun-text'}`}>
              {label} ({n})
            </button>
          ))}
        </div>
      )}

      <ul className="space-y-2">
        {visible.map(s => {
          const st = STATUS[s.status] || STATUS.pending
          const game = s.games
          return (
            <li key={s.id} className="rounded-lg bg-xogun-bg/60 border border-xogun-border p-2.5 text-xs space-y-1">
              <div className="flex items-start gap-2">
                <button onClick={() => game && setDetail(game)} disabled={!game}
                  className="flex-1 min-w-0 text-left flex items-center gap-1 text-sm text-xogun-text hover:text-xogun-accent disabled:hover:text-xogun-text">
                  <span className="truncate">{game?.name || tx("Xogo eliminado")}</span>
                  {game && <ChevronRight size={14} className="flex-shrink-0 text-xogun-muted" aria-hidden="true" />}
                </button>
                <span className={`badge border ${st.cls} text-[10px] flex-shrink-0`}>{st.emoji} {st.label()}</span>
              </div>
              <p className="text-xogun-muted">
                <b className="text-xogun-accent font-medium">{fieldLabel(s.field)}</b> · {fmtDate(s.created_at)}
                {s.reviewed_at && s.status !== 'pending' && <> · {tx("revisada o {0}", fmtDate(s.reviewed_at))}</>}
              </p>
              <p className="text-xogun-text line-clamp-3 whitespace-pre-line break-words">→ {valueText(s.new_value, { ...meta, field: s.field })}</p>
              {s.note && <p className="italic text-xogun-muted break-words">“{s.note}”</p>}
              {s.review_note && (
                <p className="rounded-md bg-xogun-surface/60 px-2 py-1 text-xogun-text break-words">
                  💬 {tx("Quen a revisou:")} {s.review_note}
                </p>
              )}
            </li>
          )
        })}
      </ul>

      {visible.length < list.length && (
        <button onClick={() => setShown(n => n + STEP * 2)} className="btn-secondary text-xs w-full">
          {tx("Ver máis ({0})", list.length - visible.length)}
        </button>
      )}

      {detail && <GameDetail game={detail} onClose={() => setDetail(null)} canEdit={false} />}
    </div>
  )
}
