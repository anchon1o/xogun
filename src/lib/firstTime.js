import { supabase } from './supabase'
import { fetchCircle, fetchFinishedWithPlayers, buildPlayedBy } from './explainers'

/**
 * Plan 42 · «Explicar na mesa». Quen dos xogadores da sesión de Ferramentas aínda non xogou
 * o xogo da sesión. Os xogadores da sesión son nomes: cada nome lígase á miña conta ou a
 * unha persoa do meu círculo (amizades + grupos) polo nome amosado; se non, queda como
 * convidado e só conta se aparece cun `guest_name` igual nunha partida rematada visible.
 * «Xogou» = igual ca «Pode explicalo» (38.1): `times_played > 0` ou partida rematada visible.
 * Os nomes por defecto («Xogador 1», «Jugador 2») non contan.
 * O resultado gárdase na sesión con useToolState('firstTime') e o Marcador léo ao gardar.
 */

const key = s => String(s || '').trim().toLowerCase()
const DEFAULT_NAME = /^(xogador|jugador|player)\s*\d+$/i
const isUuid = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
const personName = p => p?.display_name || p?.email?.replace('@xogun.app', '') || ''

export const playersKey = names => names.map(key).join('|')

/** Devolve os nomes (na orde da sesión) que aínda non xogaron `gameId`. Lanza se falla a rede. */
export async function fetchFirstTimers(gameId, playerNames, me) {
  const names = playerNames.filter(n => n && !DEFAULT_NAME.test(String(n).trim()))
  if (!gameId || !names.length) return []
  const circle = await fetchCircle(me?.id)
  const byName = {}
  for (const p of [me, ...circle]) { const k = key(personName(p)); if (p?.id && k && !byName[k]) byName[k] = p.id }
  const people = names.map(n => ({ id: byName[key(n)] || `n:${key(n)}`, name: n }))
  const ids = [...new Set(people.map(p => p.id).filter(isUuid))]
  const [{ data: rows, error }, matches] = await Promise.all([
    ids.length
      ? supabase.from('user_games').select('user_id, game_id, times_played').eq('game_id', gameId).in('user_id', ids).gt('times_played', 0)
      : Promise.resolve({ data: [] }),
    fetchFinishedWithPlayers([gameId]),
  ])
  if (error) throw error
  const played = new Set(buildPlayedBy(rows || [], matches, people)[gameId] || [])
  return people.filter(p => !played.has(p.id)).map(p => p.name)
}

/** Para o Marcador: os nomes «primeira vez» gardados nesta sesión para este xogo (ou null). */
export function readFirstTimers(sessionId, gameId) {
  if (!sessionId || !gameId) return null
  try {
    const raw = JSON.parse(localStorage.getItem(`xogun.tool.${sessionId}.firstTime`) || 'null')
    const v = raw?.v
    return v && v.gameId === gameId && v.names?.length ? v.names : null
  } catch { return null }
}

export const FIRST_TIME_EVENT = 'xogun:first-time-done'

/** Tras gardar a primeira partida: xa ninguén é «primeira vez» nesta sesión (non se volve preguntar). */
export function markFirstTimeDone(sessionId) {
  if (!sessionId) return
  const k = `xogun.tool.${sessionId}.firstTime`
  try {
    const raw = JSON.parse(localStorage.getItem(k) || 'null')
    if (raw?.v) localStorage.setItem(k, JSON.stringify({ v: { ...raw.v, names: [] }, t: Date.now() }))
  } catch { /* sen almacenamento */ }
  window.dispatchEvent(new CustomEvent(FIRST_TIME_EVENT, { detail: sessionId }))
}
