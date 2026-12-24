import { useEffect, useState } from 'react'
import { HelpCircle, ChevronRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { GAME_LIST_COLUMNS } from '../../hooks/useGames'
import { tx, locale } from '../../i18n'

/**
 * Plan 38.2 · Lembrete no Inicio das «Dúbidas de regras» (táboa rule_questions, sql/cousas-28)
 * sen resposta dos xogos das próximas quedadas (sesións planificadas de −4 h a +21 días nas
 * que son creador ou convidado e non dixen «Non vou»). Xogos da quedada: `game_id`, o
 * `game_name` «A · B» buscado por nome exacto e os marcados en `session_bring`. A RLS só
 * deixa ver as dúbidas dos meus grupos. Tocar un xogo abre a ficha (pestana Xogar, onde
 * están as dúbidas para respondelas). Sen nada, non sae.
 */
const AHEAD_DAYS = 21
const SHOWN = 4

function fmtWhen(iso) {
  return new Date(iso).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function RuleQuestionsReminder({ userId, onOpen }) {
  const [items, setItems] = useState([]) // [{ game, session, questions: [texto] }]
  const [all, setAll] = useState(false)

  useEffect(() => {
    if (!userId) return
    let alive = true
    ;(async () => {
      try {
        const now = Date.now()
        const { data: ms, error } = await supabase.from('matches')
          .select('id, planned_at, created_by, game_id, game_name, games(name)')
          .eq('status', 'planned')
          .gte('planned_at', new Date(now - 4 * 36e5).toISOString())
          .lte('planned_at', new Date(now + AHEAD_DAYS * 864e5).toISOString())
          .order('planned_at').limit(20)
        if (error || !ms?.length) { if (alive) setItems([]); return }
        const ids = ms.map(m => m.id)
        const [{ data: inv }, { data: br }] = await Promise.all([
          supabase.from('session_invites').select('match_id, rsvp').eq('user_id', userId).in('match_id', ids),
          supabase.from('session_bring').select('match_id, game_id').in('match_id', ids),
        ])
        const rsvp = Object.fromEntries((inv || []).map(i => [i.match_id, i.rsvp]))
        const mine = ms.filter(m => m.created_by === userId || (m.id in rsvp && rsvp[m.id] !== 'not_going'))
        if (!mine.length) { if (alive) setItems([]); return }

        // Xogos de cada quedada (a máis próxima primeiro, cada xogo só unha vez)
        const names = [...new Set(mine.filter(m => !m.game_id && m.game_name).flatMap(m => m.game_name.split(' · ').map(x => x.trim()).filter(Boolean)))]
        const { data: byName } = names.length ? await supabase.from('games').select('id, name').in('name', names) : { data: [] }
        const sessionOf = {}
        for (const m of mine) {
          const gids = [
            m.game_id,
            ...(!m.game_id && m.game_name ? m.game_name.split(' · ').map(n => (byName || []).find(g => g.name === n.trim())?.id) : []),
            ...(br || []).filter(r => r.match_id === m.id).map(r => r.game_id),
          ].filter(Boolean)
          for (const gid of gids) if (!sessionOf[gid]) sessionOf[gid] = m
        }
        const gameIds = Object.keys(sessionOf)
        if (!gameIds.length) { if (alive) setItems([]); return }

        const { data: qs, error: qErr } = await supabase.from('rule_questions')
          .select('game_id, question, created_at').in('game_id', gameIds).is('answer', null)
          .order('created_at', { ascending: false }).limit(100)
        if (qErr || !qs?.length) { if (alive) setItems([]); return }
        const qIds = [...new Set(qs.map(q => q.game_id))]
        const { data: games } = await supabase.from('games').select(GAME_LIST_COLUMNS).in('id', qIds)
        if (!alive) return
        setItems(qIds
          .map(gid => ({
            game: (games || []).find(g => g.id === gid),
            session: sessionOf[gid],
            questions: qs.filter(q => q.game_id === gid).map(q => q.question),
          }))
          .filter(x => x.game)
          .sort((a, b) => a.session.planned_at.localeCompare(b.session.planned_at) || a.game.name.localeCompare(b.game.name)))
      } catch {
        if (alive) setItems([])
      }
    })()
    return () => { alive = false }
  }, [userId])

  if (!items.length) return null
  const total = items.reduce((n, x) => n + x.questions.length, 0)
  const shown = all || items.length <= SHOWN + 1 ? items : items.slice(0, SHOWN)

  return (
    <section className="card p-4" aria-labelledby="rule-q-reminder-title">
      <h2 id="rule-q-reminder-title" className="text-sm font-medium mb-1 flex items-center gap-2">
        <HelpCircle size={14} className="text-xogun-accent" aria-hidden="true" /> {tx("Dúbidas antes da quedada")}
      </h2>
      <p className="text-[11px] text-xogun-muted mb-2">
        {total === 1 ? tx("Hai 1 dúbida de regras sen resposta nos xogos da próxima quedada.") : tx("Hai {0} dúbidas de regras sen resposta nos xogos das próximas quedadas.", total)}
      </p>
      <ul className="space-y-1">
        {shown.map(({ game, session, questions }) => (
          <li key={game.id}>
            <button type="button" onClick={() => onOpen?.(game)}
              className="w-full flex items-start gap-3 -mx-2 px-2 py-2 rounded-lg hover:bg-xogun-surface transition-colors text-left">
              <span className="flex-1 min-w-0">
                <span className="block text-sm truncate">{game.name}</span>
                <span className="block text-[11px] text-xogun-green truncate first-letter:uppercase">{fmtWhen(session.planned_at)}</span>
                {questions.slice(0, 2).map((q, i) => (
                  <span key={i} className="block text-[11px] text-xogun-muted line-clamp-2">❓ {q}</span>
                ))}
                {questions.length > 2 && <span className="block text-[11px] text-xogun-muted">{tx("e {0} máis", questions.length - 2)}</span>}
              </span>
              <span className="flex items-center gap-0.5 text-xs text-xogun-accent flex-shrink-0 mt-0.5">
                {tx("Responder")} <ChevronRight size={14} aria-hidden="true" />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length < items.length && (
        <button type="button" onClick={() => setAll(true)} className="btn-ghost text-xs mt-1">{tx("Ver {0} máis", items.length - shown.length)}</button>
      )}
    </section>
  )
}
