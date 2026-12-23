import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { tx } from '../i18n'

const PAST_DAYS = 120   // ata canto atrás se buscan quedadas
const PAST_MAX = 6      // cantas se ofrecen

/**
 * Plan 32.2: quedadas pasadas nas que estiven (creei ou convidáronme), para repetilas
 * en «Que xogamos?». Cada unha: { id, planned_at, title, going: [{id, name}],
 * playedIds: [game_id] (partidas rematadas dese día, `session_matches`), plannedId, plannedNames }.
 * Sen a función `session_matches` (sql/cousas-17) só se usan os xogos planificados e os levados.
 */
export function usePastSessions(userId) {
  const [list, setList] = useState([])
  useEffect(() => {
    if (!userId) return
    let alive = true
    ;(async () => {
      try {
        const now = Date.now()
        const { data: ms, error } = await supabase.from('matches')
          .select('id, planned_at, game_id, game_name, created_by, games(name)')
          .eq('status', 'planned')
          .gte('planned_at', new Date(now - PAST_DAYS * 864e5).toISOString())
          .lte('planned_at', new Date(now - 6 * 36e5).toISOString())
          .order('planned_at', { ascending: false }).limit(20)
        if (error || !ms?.length) return
        const ids = ms.map(m => m.id)
        const [{ data: inv }, { data: creators }] = await Promise.all([
          supabase.from('session_invites').select('match_id, user_id, rsvp, profiles(display_name)').in('match_id', ids),
          supabase.from('profiles').select('id, display_name').in('id', [...new Set(ms.map(m => m.created_by))]),
        ])
        const mine = ms
          .filter(m => m.created_by === userId || (inv || []).some(i => i.match_id === m.id && i.user_id === userId))
          .slice(0, PAST_MAX)
        if (!mine.length || !alive) return
        const mineIds = mine.map(m => m.id)
        const [{ data: br }, played] = await Promise.all([
          supabase.from('session_bring').select('match_id, game_id').in('match_id', mineIds),
          Promise.all(mine.map(m => supabase.rpc('session_matches', { p_session: m.id })
            .then(({ data, error: e }) => (e ? [] : data || []))
            .catch(() => []))),
        ])
        if (!alive) return
        const out = mine.map((m, idx) => {
          // Quen foi: quen a creou + convidados que non dixeron «Non vou»
          const going = [{ id: m.created_by, name: (creators || []).find(c => c.id === m.created_by)?.display_name || tx("Alguén") }]
          for (const i of (inv || []).filter(i => i.match_id === m.id && i.rsvp !== 'not_going'))
            if (!going.some(x => x.id === i.user_id)) going.push({ id: i.user_id, name: i.profiles?.display_name || tx("Usuario") })
          const playedIds = [...new Set((played[idx] || []).map(r => r.game_id).filter(Boolean))]
          const broughtIds = [...new Set((br || []).filter(r => r.match_id === m.id).map(r => r.game_id))]
          const plannedNames = !m.game_id && m.game_name ? m.game_name.split(' · ').map(s => s.trim()).filter(Boolean) : []
          return {
            id: m.id,
            planned_at: m.planned_at,
            title: m.game_name || m.games?.name || tx("Sesión de xogo"),
            going,
            playedIds,
            broughtIds,
            plannedId: m.game_id || null,
            plannedNames,
            matches: (played[idx] || []).length,
          }
        })
        setList(out)
      } catch { /* sen quedadas pasadas */ }
    })()
    return () => { alive = false }
  }, [userId])
  return list
}

/** Xogos dunha quedada pasada: os xogados ese día; se non houbo partidas, os planificados e os levados. */
export function pastSessionGameIds(x, games) {
  if (!x) return []
  if (x.playedIds.length) return x.playedIds
  const ids = new Set(x.broughtIds)
  if (x.plannedId) ids.add(x.plannedId)
  for (const name of x.plannedNames) {
    const g = (games || []).find(g => g.name === name)
    if (g) ids.add(g.id)
  }
  return [...ids]
}
