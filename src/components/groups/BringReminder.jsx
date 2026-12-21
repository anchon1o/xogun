import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Backpack, ChevronRight, AlertTriangle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { tx, locale } from '../../i18n'

// Lembrete no Inicio do que levas ás próximas quedadas (Plan 18.1).
// Le as túas marcas «Eu levo este» (`session_bring`, sql/cousas-19) das sesións
// planificadas que veñen (de −4 h a +21 días) e avisa se outra persoa leva o mesmo,
// se o xogo está prestado ou se dixeches «Non vou». Sen a táboa ou sen marcas, non sae.
// `collection`: a túa colección (para saber se un xogo está prestado).

const AHEAD_DAYS = 21
const DAY = 864e5

function fmtWhen(iso) {
  return new Date(iso).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function BringReminder({ userId, collection = [] }) {
  const [sessions, setSessions] = useState([]) // [{ match, rsvp, games: [{ id, name, others: [nome] }] }]

  useEffect(() => {
    if (!userId) return
    let alive = true
    ;(async () => {
      try {
        const { data: mine, error } = await supabase.from('session_bring')
          .select('match_id, game_id').eq('user_id', userId).limit(200)
        if (error || !mine?.length) { if (alive) setSessions([]); return }
        const matchIds = [...new Set(mine.map(r => r.match_id))]
        const now = Date.now()
        const { data: matches } = await supabase.from('matches')
          .select('id, planned_at, status, game_name, created_by, games(name)')
          .in('id', matchIds).eq('status', 'planned')
          .gte('planned_at', new Date(now - 4 * 36e5).toISOString())
          .lte('planned_at', new Date(now + AHEAD_DAYS * DAY).toISOString())
        const soon = matches || []
        if (!soon.length) { if (alive) setSessions([]); return }
        const soonIds = soon.map(m => m.id)
        const gameIds = [...new Set(mine.filter(r => soonIds.includes(r.match_id)).map(r => r.game_id))]

        const [{ data: games }, { data: all }, { data: invites }] = await Promise.all([
          supabase.from('games').select('id, name').in('id', gameIds),
          supabase.from('session_bring').select('match_id, game_id, user_id').in('match_id', soonIds).neq('user_id', userId),
          supabase.from('session_invites').select('match_id, rsvp').eq('user_id', userId).in('match_id', soonIds),
        ])
        // Nomes de quen leva o mesmo ca min
        const dupIds = [...new Set((all || []).filter(r => mine.some(m => m.match_id === r.match_id && m.game_id === r.game_id)).map(r => r.user_id))]
        const { data: people } = dupIds.length
          ? await supabase.from('profiles').select('id, display_name').in('id', dupIds)
          : { data: [] }
        if (!alive) return

        const nameOf = id => (people || []).find(p => p.id === id)?.display_name || tx("Alguén")
        const gameName = id => (games || []).find(g => g.id === id)?.name
        const rsvp = Object.fromEntries((invites || []).map(i => [i.match_id, i.rsvp]))
        setSessions(soon
          .map(match => ({
            match,
            rsvp: match.created_by === userId ? 'going' : rsvp[match.id],
            games: mine.filter(r => r.match_id === match.id)
              .map(r => ({
                id: r.game_id,
                name: gameName(r.game_id),
                others: (all || []).filter(o => o.match_id === match.id && o.game_id === r.game_id).map(o => nameOf(o.user_id)),
              }))
              .filter(g => g.name)
              .sort((a, b) => a.name.localeCompare(b.name)),
          }))
          .filter(s => s.games.length)
          .sort((a, b) => a.match.planned_at.localeCompare(b.match.planned_at)))
      } catch {
        if (alive) setSessions([])
      }
    })()
    return () => { alive = false }
  }, [userId])

  if (!sessions.length) return null
  const loanedTo = Object.fromEntries(collection.filter(x => x.loaned_to).map(x => [x.game_id || x.games?.id, x.loaned_to]))
  const total = sessions.reduce((n, s) => n + s.games.length, 0)

  return (
    <section className="card p-4" aria-labelledby="bring-reminder-title">
      <h2 id="bring-reminder-title" className="text-sm font-medium mb-1 flex items-center gap-2">
        <Backpack size={14} className="text-xogun-accent" aria-hidden="true" /> {tx("Para levar á quedada")}
      </h2>
      <p className="text-[11px] text-xogun-muted mb-2">
        {total === 1 ? tx("Comprometícheste a levar 1 xogo.") : tx("Comprometícheste a levar {0} xogos.", total)}
      </p>
      <ul className="space-y-1">
        {sessions.map(({ match, rsvp, games }) => (
          <li key={match.id}>
            <Link to={`/calendario?sesion=${match.id}`}
              className="flex items-start gap-3 -mx-2 px-2 py-2 rounded-lg hover:bg-xogun-surface transition-colors">
              <span className="flex-1 min-w-0">
                <span className="block text-xs text-xogun-green truncate first-letter:uppercase">{fmtWhen(match.planned_at)}</span>
                <span className="block text-[11px] text-xogun-muted truncate">{match.game_name || match.games?.name || tx("Sesión de xogo")}</span>
                <span className="block mt-1 space-y-0.5">
                  {games.map(g => {
                    const lent = loanedTo[g.id]
                    return (
                      <span key={g.id} className="block text-sm">
                        <span className="text-xogun-accent" aria-hidden="true">• </span>{g.name}
                        {g.others.length > 0 && (
                          <span className="block text-[11px] text-xogun-red pl-3">
                            <AlertTriangle size={10} className="inline mr-0.5 -mt-0.5" aria-hidden="true" />
                            {tx("Tamén o leva: {0}", g.others.join(', '))}
                          </span>
                        )}
                        {lent && (
                          <span className="block text-[11px] text-xogun-red pl-3">
                            <AlertTriangle size={10} className="inline mr-0.5 -mt-0.5" aria-hidden="true" />
                            {tx("Está prestado a {0}", lent)}
                          </span>
                        )}
                      </span>
                    )
                  })}
                </span>
                {rsvp === 'not_going' && (
                  <span className="block text-[11px] text-xogun-red mt-1">
                    {tx("Dixeches «Non vou»: quita a marca para que o leve outra persoa.")}
                  </span>
                )}
              </span>
              <ChevronRight size={16} className="text-xogun-muted flex-shrink-0 mt-1" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
