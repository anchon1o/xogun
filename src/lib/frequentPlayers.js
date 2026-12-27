import { useEffect, useState } from 'react'
import { fetchVisibleFinished, forgetVisibleFinished } from './groupChallenge'

// Plan 52 · Persoas coas que máis xogas, para engadilas cun toque
// («Apuntar unha partida» na ficha e «Nova sesión» de Ferramentas).
// Sae das partidas rematadas que podes ver (as que gardaches e aquelas nas que xogaches).
// Agrúpanse polo nome amosado en minúsculas (igual ca Rivais e a Clasificación).
// Non contan ti (conta ou nome igual ao teu) nin os nomes por defecto («Xogador 2»).
// Con `gameId`, as que xogaron ese xogo van primeiro (cada partida dese xogo vale por 4).

export const MATCHES_EVENT = 'xogun:matches-changed'
const DEFAULT_NAME = /^(xogador|jugador|player)\s*\d+$/i

const nameOf = p => (p.profiles?.display_name || p.guest_name || '').trim()

export function isDefaultPlayerName(name) {
  return DEFAULT_NAME.test((name || '').trim())
}

export function frequentPlayers(matches, userId, myName, { gameId = null, limit = 8 } = {}) {
  const me = (myName || '').trim().toLowerCase()
  const people = new Map()
  for (const m of matches || []) {
    if (m.status && m.status !== 'finished') continue
    const t = new Date(m.finished_at || m.started_at || m.created_at).getTime() || 0
    const sameGame = !!gameId && m.game_id === gameId
    const seen = new Set()
    for (const p of m.match_players || []) {
      if (userId && p.user_id === userId) continue
      const name = nameOf(p)
      const key = name.toLowerCase()
      if (!name || key === me || isDefaultPlayerName(name) || seen.has(key)) continue
      seen.add(key)
      const r = people.get(key) || { key, name, count: 0, withGame: 0, last: 0 }
      r.count++
      if (sameGame) r.withGame++
      if (t > r.last) r.last = t
      people.set(key, r)
    }
  }
  return [...people.values()]
    .sort((a, b) => (b.count + b.withGame * 3) - (a.count + a.withGame * 3) || b.last - a.last || a.name.localeCompare(b.name))
    .slice(0, limit)
}

// Avisa de que hai unha partida nova (refresca as estatísticas da ficha e a cache de partidas)
export function announceMatchSaved(gameId) {
  forgetVisibleFinished()
  try { window.dispatchEvent(new CustomEvent(MATCHES_EVENT, { detail: { gameId } })) } catch { /* */ }
}

export function useFrequentPlayers(userId, myName, gameId, limit = 8) {
  const [list, setList] = useState([])
  useEffect(() => {
    if (!userId) { setList([]); return }
    let cancel = false
    const load = () => fetchVisibleFinished().then(data => {
      if (!cancel) setList(frequentPlayers(data, userId, myName, { gameId, limit }))
    })
    load()
    window.addEventListener(MATCHES_EVENT, load)
    return () => { cancel = true; window.removeEventListener(MATCHES_EVENT, load) }
  }, [userId, myName, gameId, limit])
  return list
}
