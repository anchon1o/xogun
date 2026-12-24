import { supabase } from './supabase'

/**
 * Plan 38.1 · «Quen o explica»: quen dunha lista de persoas xa xogou cada xogo e pode
 * explicalo. Sen táboas novas: conta `user_games.times_played > 0` desa persoa ou estar
 * nunha partida rematada visible (match_players.user_id, ou convidado co nome igual ao
 * nome amosado da persoa, porque o Marcador garda nomes; igual ca Rivais/Clasificación).
 * Só se ven as partidas que a RLS deixa ver (as miñas e aquelas nas que xoguei).
 */

const key = s => String(s || '').trim().toLowerCase()

/** Partidas rematadas visibles cos seus xogadores (se falla o embebido, sen xogadores). */
export async function fetchFinishedWithPlayers(gameIds = null) {
  let q = supabase.from('matches').select('game_id, match_players(user_id, guest_name)').eq('status', 'finished').not('game_id', 'is', null)
  if (gameIds) q = q.in('game_id', gameIds)
  const { data, error } = await q
  if (!error) return data || []
  let q2 = supabase.from('matches').select('game_id').eq('status', 'finished').not('game_id', 'is', null)
  if (gameIds) q2 = q2.in('game_id', gameIds)
  const { data: plain } = await q2
  return plain || []
}

/**
 * userRows: [{ user_id, game_id, times_played }]; matches: [{ game_id, match_players }];
 * people: [{ id, name }]. Devolve { game_id: [id] } na orde de `people`.
 */
export function buildPlayedBy(userRows, matches, people) {
  const byGame = {}
  const add = (gid, id) => { const s = (byGame[gid] ||= new Set()); s.add(id) }
  const ids = new Set(people.map(p => p.id))
  const byName = {}
  for (const p of people) { const k = key(p.name); if (k && !byName[k]) byName[k] = p.id }
  for (const r of userRows || []) if (r.times_played > 0 && ids.has(r.user_id)) add(r.game_id, r.user_id)
  for (const m of matches || []) {
    for (const mp of m.match_players || []) {
      if (mp.user_id && ids.has(mp.user_id)) add(m.game_id, mp.user_id)
      else if (!mp.user_id && byName[key(mp.guest_name)]) add(m.game_id, byName[key(mp.guest_name)])
    }
  }
  const out = {}
  for (const [gid, set] of Object.entries(byGame)) out[gid] = people.map(p => p.id).filter(id => set.has(id))
  return out
}

/** Para uns xogos concretos (quedada): consulta e calcula. */
export async function fetchPlayedBy(gameIds, people) {
  if (!gameIds.length || !people.length) return {}
  try {
    const [{ data: rows }, matches] = await Promise.all([
      supabase.from('user_games').select('user_id, game_id, times_played')
        .in('user_id', people.map(p => p.id)).in('game_id', gameIds).gt('times_played', 0),
      fetchFinishedWithPlayers(gameIds),
    ])
    return buildPlayedBy(rows || [], matches, people)
  } catch {
    return {}
  }
}
