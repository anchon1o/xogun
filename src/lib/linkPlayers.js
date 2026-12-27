import { supabase } from './supabase'
import { fetchCircle } from './explainers'
import { isDefaultPlayerName } from './frequentPlayers'

// Plan 53 · Partidas ligadas ás contas.
// O Marcador e «Apuntar unha partida» gardan os xogadores polo nome (`guest_name`).
// Ao gardar, os nomes que coinciden (sen maiúsculas nin espazos) co nome amosado dunha
// persoa da miña xente (amizades aceptadas + compañeiros de grupo) ou co meu gárdanse
// tamén coa súa conta (`match_players.user_id`), así a partida sáelle a esa persoa
// (Partidas, Estatísticas, Rivais…). O `guest_name` queda igual (o Marcador actualiza
// os xogadores polo nome). Se dúas persoas teñen o mesmo nome, non se liga ningunha.
// Cada conta só unha vez por partida. Os nomes por defecto («Xogador 2») non se ligan.

const key = s => String(s || '').trim().toLowerCase()
export const personName = p => p?.display_name || p?.email?.replace('@xogun.app', '') || ''

const TTL = 5 * 60 * 1000
const cache = new Map() // userId → { at, people }

/** Eu + a miña xente, con nome amosado: [{ id, name, me }]. Cache en memoria 5 min. */
export async function fetchLinkablePeople(userId) {
  if (!userId) return []
  const hit = cache.get(userId)
  if (hit && Date.now() - hit.at < TTL) return hit.people
  const [circle, { data: mine }] = await Promise.all([
    fetchCircle(userId),
    supabase.from('profiles').select('id, display_name, email').eq('id', userId).maybeSingle(),
  ])
  const people = []
  if (mine) people.push({ id: mine.id, name: personName(mine), me: true })
  for (const p of circle) people.push({ id: p.id, name: personName(p), me: false })
  const clean = people.filter(p => p.id && p.name)
  // Só se garda se se leu algo (sen rede, fetchCircle devolve baleiro)
  if (clean.length) cache.set(userId, { at: Date.now(), people: clean })
  return clean
}

/** Mapa nome en minúsculas → id, sen os nomes repetidos (ambiguos). */
export function nameIndex(people) {
  const count = new Map()
  for (const p of people) { const k = key(p.name); if (k) count.set(k, (count.get(k) || 0) + 1) }
  const out = new Map()
  for (const p of people) { const k = key(p.name); if (k && count.get(k) === 1) out.set(k, p.id) }
  return out
}

/** Pon `user_id` aos xogadores sen conta cuxo nome coincide. Puro (para probas). */
export function linkByName(players, people) {
  const idx = nameIndex(people)
  const used = new Set((players || []).map(p => p.user_id).filter(Boolean))
  return (players || []).map(p => {
    if (p.user_id || !p.guest_name || isDefaultPlayerName(p.guest_name)) return p
    const id = idx.get(key(p.guest_name))
    if (!id || used.has(id)) return p
    used.add(id)
    return { ...p, user_id: id }
  })
}

/** Liga os xogadores antes de gardar. Se algo falla (sen rede), devólveos igual. */
export async function linkPlayersToAccounts(userId, players) {
  if (!userId || !players?.length) return players
  try {
    const people = await fetchLinkablePeople(userId)
    return people.length ? linkByName(players, people) : players
  } catch {
    return players
  }
}
