// Plan 44.2: «Por revisar» no Inicio dos admins: xogos novos pendentes de aprobar
// (aprobar cun toque) e fichas con suxestións pendentes (tocar abre a ficha, onde se revisan).
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ClipboardCheck, CheckCircle, ChevronRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { GAME_LIST_COLUMNS } from '../../hooks/useGames'
import { useToast } from '../../contexts/ToastContext'
import { tx } from '../../i18n'
import { SUGGESTIONS_EVENT, approveGame, fieldLabel } from '../../lib/suggestions'

const MAX_ROWS = 5

export default function AdminReview({ userId, onOpen }) {
  const toast = useToast()
  const [games, setGames] = useState([])       // xogos sen aprobar
  const [byGame, setByGame] = useState([])     // [{ game, fields: [], count }]
  const [busy, setBusy] = useState(null)
  const [showAll, setShowAll] = useState(false)

  const load = useCallback(async () => {
    const [g, s] = await Promise.all([
      supabase.from('games').select(`${GAME_LIST_COLUMNS}, profiles!added_by(display_name)`)
        .eq('approved', false).order('created_at').limit(30),
      supabase.from('game_edit_suggestions').select(`id, field, game_id, games(${GAME_LIST_COLUMNS})`)
        .eq('status', 'pending').order('created_at').limit(200),
    ])
    if (!g.error) setGames(g.data || [])
    if (!s.error) {
      const map = new Map()
      for (const row of s.data || []) {
        if (!row.games) continue
        const cur = map.get(row.game_id) || { game: row.games, fields: new Set(), count: 0 }
        cur.fields.add(row.field)
        cur.count++
        map.set(row.game_id, cur)
      }
      setByGame([...map.values()].map(x => ({ ...x, fields: [...x.fields] })))
    }
  }, [])

  useEffect(() => {
    load()
    window.addEventListener(SUGGESTIONS_EVENT, load)
    return () => window.removeEventListener(SUGGESTIONS_EVENT, load)
  }, [load])

  if (!games.length && !byGame.length) return null

  async function approve(game) {
    setBusy(game.id)
    const { error } = await approveGame(game, userId)
    setBusy(null)
    if (error) return toast.error(tx("Non se puido gardar"))
    toast.success(tx("«{0}» xa está no catálogo", game.name))
    setGames(list => list.filter(x => x.id !== game.id))
  }

  const rows = [
    ...games.map(g => ({ kind: 'game', id: `g${g.id}`, game: g })),
    ...byGame.map(x => ({ kind: 'sugg', id: `s${x.game.id}`, ...x })),
  ]
  const shown = showAll || rows.length <= MAX_ROWS + 1 ? rows : rows.slice(0, MAX_ROWS)

  return (
    <section className="card p-4">
      <div className="flex items-center justify-between mb-2 gap-2">
        <h2 className="text-sm font-medium flex items-center gap-2">
          <ClipboardCheck size={14} className="text-xogun-accent" /> {tx("Por revisar")}
          <span className="text-xs text-xogun-muted font-normal">({rows.length})</span>
        </h2>
        <Link to={games.length && !byGame.length ? '/admin/xogos' : '/admin/suxestions'} className="text-xs text-xogun-accent py-1">{tx("Admin")}</Link>
      </div>
      <ul className="space-y-0.5">
        {shown.map(r => r.kind === 'game' ? (
          <li key={r.id} className="flex items-center gap-2 -mx-2 px-2 py-1.5 rounded-lg hover:bg-xogun-surface">
            <button type="button" onClick={() => onOpen?.(r.game)} className="flex-1 min-w-0 text-left">
              <span className="block text-sm truncate">{r.game.name}</span>
              <span className="block text-[11px] text-xogun-muted truncate">
                🆕 {tx("Xogo novo")}{r.game.profiles?.display_name ? ` · ${r.game.profiles.display_name}` : ''}
              </span>
            </button>
            <button type="button" onClick={() => approve(r.game)} disabled={!!busy}
              className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border border-green-500/30 text-green-400 hover:bg-green-500/10 disabled:opacity-50 flex-shrink-0">
              <CheckCircle size={13} /> {busy === r.game.id ? tx("Aprobando…") : tx("Aprobar")}
            </button>
          </li>
        ) : (
          <li key={r.id}>
            <button type="button" onClick={() => onOpen?.(r.game)}
              className="w-[calc(100%+1rem)] flex items-center gap-2 -mx-2 px-2 py-1.5 rounded-lg text-left hover:bg-xogun-surface transition-colors">
              <span className="flex-1 min-w-0">
                <span className="block text-sm truncate">{r.game.name}</span>
                <span className="block text-[11px] text-xogun-muted truncate">
                  📝 {r.count === 1 ? tx("1 suxestión") : tx("{0} suxestións", r.count)} · {r.fields.map(fieldLabel).join(', ')}
                </span>
              </span>
              <span className="text-xs text-xogun-accent flex-shrink-0">{tx("Revisar")}</span>
              <ChevronRight size={14} className="text-xogun-muted flex-shrink-0" />
            </button>
          </li>
        ))}
      </ul>
      {shown.length < rows.length && (
        <button onClick={() => setShowAll(true)} className="text-xs text-xogun-accent mt-1 py-1">
          {tx("Ver {0} máis", rows.length - shown.length)}
        </button>
      )}
    </section>
  )
}
