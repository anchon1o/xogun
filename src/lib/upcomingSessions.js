import { supabase } from './supabase'

/**
 * Xogos das próximas quedadas nas que estou (Plan 38.2, compartido con 40.1).
 * Sesións `planned` de −4 h a +`aheadDays` días das que son creador ou convidado sen «Non vou».
 * Xogos de cada sesión: `game_id`, o `game_name` «A · B» buscado por nome exacto e os de
 * `session_bring`. Cada xogo asígnase á quedada máis próxima.
 * Devolve `{ [game_id]: match }` (match: id, planned_at, created_by, game_id, game_name) ou {} se non hai nada / falla.
 */
export async function fetchUpcomingSessionGames(userId, aheadDays = 21) {
  if (!userId) return {}
  const now = Date.now()
  const { data: ms, error } = await supabase.from('matches')
    .select('id, planned_at, created_by, game_id, game_name')
    .eq('status', 'planned')
    .gte('planned_at', new Date(now - 4 * 36e5).toISOString())
    .lte('planned_at', new Date(now + aheadDays * 864e5).toISOString())
    .order('planned_at').limit(20)
  if (error || !ms?.length) return {}
  const ids = ms.map(m => m.id)
  const [{ data: inv }, { data: br }] = await Promise.all([
    supabase.from('session_invites').select('match_id, rsvp').eq('user_id', userId).in('match_id', ids),
    supabase.from('session_bring').select('match_id, game_id').in('match_id', ids),
  ])
  const rsvp = Object.fromEntries((inv || []).map(i => [i.match_id, i.rsvp]))
  const mine = ms.filter(m => m.created_by === userId || (m.id in rsvp && rsvp[m.id] !== 'not_going'))
  if (!mine.length) return {}

  const split = s => s.split(' · ').map(x => x.trim()).filter(Boolean)
  const names = [...new Set(mine.filter(m => !m.game_id && m.game_name).flatMap(m => split(m.game_name)))]
  const { data: byName } = names.length ? await supabase.from('games').select('id, name').in('name', names) : { data: [] }
  const sessionOf = {}
  for (const m of mine) {
    const gids = [
      m.game_id,
      ...(!m.game_id && m.game_name ? split(m.game_name).map(n => (byName || []).find(g => g.name === n)?.id) : []),
      ...(br || []).filter(r => r.match_id === m.id).map(r => r.game_id),
    ].filter(Boolean)
    for (const gid of gids) if (!sessionOf[gid]) sessionOf[gid] = m
  }
  return sessionOf
}
