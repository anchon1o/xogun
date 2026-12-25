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

const PROFILE_FIELDS = 'id, display_name, email, avatar_id, avatar_color'

/**
 * Plan 39.1 · A miña xente: amizades aceptadas + compañeiros dos meus grupos (sen min),
 * cos seus perfís. Se algunha consulta falla, devolve o que se puido ler.
 */
export async function fetchCircle(userId) {
  if (!userId) return []
  const byId = new Map()
  try {
    const [{ data: fr }, { data: gr }] = await Promise.all([
      supabase.from('friendships').select('requester, addressee, status')
        .or(`requester.eq.${userId},addressee.eq.${userId}`),
      supabase.from('groups').select(`id, group_members(user_id, profiles(${PROFILE_FIELDS}))`),
    ])
    for (const g of gr || []) {
      const members = g.group_members || []
      if (!members.some(m => m.user_id === userId)) continue
      for (const m of members) if (m.profiles && m.user_id !== userId) byId.set(m.user_id, m.profiles)
    }
    const friendIds = (fr || []).filter(f => f.status === 'accepted')
      .map(f => (f.requester === userId ? f.addressee : f.requester))
      .filter(id => id && id !== userId && !byId.has(id))
    if (friendIds.length) {
      const { data: profs } = await supabase.from('profiles').select(PROFILE_FIELDS).in('id', friendIds)
      for (const p of profs || []) byId.set(p.id, p)
    }
  } catch { /* sen rede: o que haxa */ }
  return [...byId.values()]
}

const personName = p => p?.display_name || p?.email?.replace('@xogun.app', '') || ''

/**
 * Plan 39.1 · Quen da miña xente xogou un xogo: veces xogado na súa colección (se a RLS
 * deixa ver a fila) e partidas rematadas visibles nas que está (conta ou nome igual).
 * Devolve [{ profile, times, plays }] ordenado de máis a menos experiencia.
 */
export async function fetchGameExplainers(gameId, userId) {
  const circle = await fetchCircle(userId)
  if (!gameId || !circle.length) return []
  const ids = circle.map(p => p.id)
  const [{ data: rows }, matches] = await Promise.all([
    supabase.from('user_games').select('user_id, times_played').eq('game_id', gameId).in('user_id', ids).gt('times_played', 0)
      .then(r => r, () => ({ data: [] })),
    fetchFinishedWithPlayers([gameId]).catch(() => []),
  ])
  const stats = new Map(circle.map(p => [p.id, { profile: p, times: 0, plays: 0 }]))
  const byName = {}
  for (const p of circle) { const k = key(personName(p)); if (k && !byName[k]) byName[k] = p.id }
  for (const r of rows || []) { const s = stats.get(r.user_id); if (s) s.times = Math.max(s.times, r.times_played || 0) }
  for (const m of matches || []) {
    const seen = new Set()
    for (const mp of m.match_players || []) {
      const id = mp.user_id ? (stats.has(mp.user_id) ? mp.user_id : null) : byName[key(mp.guest_name)]
      if (id && !seen.has(id)) { seen.add(id); stats.get(id).plays++ }
    }
  }
  return [...stats.values()]
    .filter(s => s.times > 0 || s.plays > 0)
    .sort((a, b) => Math.max(b.times, b.plays) - Math.max(a.times, a.plays) || personName(a.profile).localeCompare(personName(b.profile)))
}
