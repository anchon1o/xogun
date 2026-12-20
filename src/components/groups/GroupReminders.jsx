import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Vote, CalendarDays, ChevronRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { tx, locale } from '../../i18n'

// Lembrete no Inicio (Plan 11.2): propostas dos meus grupos que aínda non votei e
// quedadas pechadas que veñen. Se as táboas faltan ou non hai nada, non se amosa.

const RECENT_DAYS = 30   // propostas máis vellas xa non se lembran
const AHEAD_DAYS = 21    // quedadas que se amosan
const MAX_SHOWN = 4      // no móbil, o resto tras «Ver N máis» (Plan 14.4)
const DAY = 864e5

function todayISO() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function fmtWhen(iso) {
  return new Date(iso).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function fmtDay(d) {
  return new Date(`${d}T12:00:00`).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' })
}

export default function GroupReminders({ groups, userId }) {
  const [pending, setPending] = useState([])
  const [upcoming, setUpcoming] = useState([])
  const [showAll, setShowAll] = useState(false)
  const groupKey = groups.map(g => g.id).join(',')

  useEffect(() => {
    let alive = true
    const ids = groupKey ? groupKey.split(',') : []
    if (!ids.length || !userId) { setPending([]); setUpcoming([]); return }
    ;(async () => {
      const since = new Date(Date.now() - RECENT_DAYS * DAY).toISOString()
      const { data, error } = await supabase.from('group_proposals')
        .select('*').in('group_id', ids).gte('created_at', since)
        .order('created_at', { ascending: false }).limit(40)
      if (error || !alive) return
      const rows = data || []
      const today = todayISO()

      // Sen votar: abertas, doutras persoas, sen día pasado e sen ningún voto meu
      const open = rows.filter(p => !p.closed_at && p.created_by !== userId && (!p.play_on || p.play_on >= today))
      const closed = rows.filter(p => p.closed_at && p.match_id)
      const matchIds = closed.map(p => p.match_id)
      const [v, m, inv] = await Promise.all([
        open.length ? supabase.from('group_proposal_votes').select('proposal_id').eq('user_id', userId).in('proposal_id', open.map(p => p.id)) : Promise.resolve({ data: [] }),
        matchIds.length ? supabase.from('matches').select('id, planned_at, game_name, status').in('id', matchIds) : Promise.resolve({ data: [] }),
        matchIds.length ? supabase.from('session_invites').select('match_id, rsvp').eq('user_id', userId).in('match_id', matchIds) : Promise.resolve({ data: [] }),
      ])
      if (!alive) return
      const voted = new Set((v.data || []).map(x => x.proposal_id))
      setPending(open.filter(p => !voted.has(p.id)))

      const now = Date.now()
      const matches = Object.fromEntries((m.data || []).map(x => [x.id, x]))
      const rsvp = Object.fromEntries((inv.data || []).map(x => [x.match_id, x.rsvp]))
      setUpcoming(closed
        .map(p => ({ proposal: p, match: matches[p.match_id], rsvp: rsvp[p.match_id] }))
        .filter(x => {
          const t = x.match?.planned_at ? new Date(x.match.planned_at).getTime() : NaN
          return x.match?.status === 'planned' && t > now - 4 * 36e5 && t < now + AHEAD_DAYS * DAY
        })
        .sort((a, b) => a.match.planned_at.localeCompare(b.match.planned_at)))
    })()
    return () => { alive = false }
  }, [groupKey, userId])

  if (!pending.length && !upcoming.length) return null
  const groupOf = id => groups.find(g => g.id === id)
  const groupLabel = id => { const g = groupOf(id); return g ? `${g.emoji || '🎲'} ${g.name}` : '' }
  // Primeiro as quedadas (teñen data), despois as propostas sen votar
  const shownUpcoming = showAll ? upcoming : upcoming.slice(0, MAX_SHOWN)
  const shownPending = showAll ? pending : pending.slice(0, Math.max(0, MAX_SHOWN - shownUpcoming.length))
  const hidden = upcoming.length + pending.length - shownUpcoming.length - shownPending.length

  return (
    <section className="card p-4 border-xogun-accent/40">
      <h2 className="text-sm font-medium mb-2 flex items-center gap-2">
        <Vote size={14} className="text-xogun-accent" /> {tx("Quedadas do grupo")}
      </h2>
      <ul className="space-y-1">
        {shownUpcoming.map(({ proposal, match, rsvp }) => (
          <li key={proposal.id}>
            <Link to={`/calendario?sesion=${match.id}`}
              className="flex items-center gap-3 -mx-2 px-2 py-2 rounded-lg hover:bg-xogun-surface transition-colors">
              <CalendarDays size={18} className="text-xogun-green flex-shrink-0" />
              <span className="flex-1 min-w-0">
                <span className="block text-sm truncate">{proposal.title}</span>
                <span className="block text-xs text-xogun-green truncate first-letter:uppercase">{fmtWhen(match.planned_at)}</span>
                <span className="block text-xs text-xogun-muted truncate">
                  {[groupLabel(proposal.group_id), match.game_name].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className={`text-[11px] whitespace-nowrap ${rsvp === 'going' ? 'text-xogun-green' : rsvp === 'not_going' ? 'text-xogun-muted' : 'text-xogun-accent'}`}>
                {rsvp === 'going' ? tx("Vas ✓") : rsvp === 'not_going' ? tx("Non vas") : rsvp ? tx("Por confirmar") : ''}
              </span>
              <ChevronRight size={16} className="text-xogun-muted flex-shrink-0" />
            </Link>
          </li>
        ))}
        {shownPending.map(p => (
          <li key={p.id}>
            <Link to={`/grupos/${p.group_id}?proposta=${p.id}`}
              className="flex items-center gap-3 -mx-2 px-2 py-2 rounded-lg hover:bg-xogun-surface transition-colors">
              <span className="text-lg leading-none flex-shrink-0" aria-hidden="true">🗳️</span>
              <span className="flex-1 min-w-0">
                <span className="block text-sm truncate">{p.title}</span>
                <span className="block text-xs text-xogun-muted truncate">
                  {[groupLabel(p.group_id), p.play_on && fmtDay(p.play_on), (p.items || []).length === 1 ? tx("1 xogo") : tx("{0} xogos", (p.items || []).length)].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className="text-[11px] text-xogun-accent whitespace-nowrap">{tx("Votar")}</span>
              <ChevronRight size={16} className="text-xogun-muted flex-shrink-0" />
            </Link>
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <button type="button" onClick={() => setShowAll(true)}
          className="text-xs text-xogun-accent mt-1 py-1.5 -my-0.5">
          {hidden === 1 ? tx("Ver 1 máis") : tx("Ver {0} máis", hidden)}
        </button>
      )}
      {pending.length > 0 && (
        <p className="text-[11px] text-xogun-muted mt-2">
          {pending.length === 1 ? tx("Tes 1 proposta sen votar.") : tx("Tes {0} propostas sen votar.", pending.length)}
        </p>
      )}
    </section>
  )
}
