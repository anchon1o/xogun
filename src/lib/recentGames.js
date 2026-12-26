import { useEffect, useState } from 'react'

// Plan 47.2: últimas fichas abertas neste dispositivo (para atallos no Inicio e na busca).
// Gárdase só o mínimo para pintar a tarxeta: id, nome e primeira portada.
const KEY = 'xogun.recentGames'
const EVENT = 'xogun:recent-games-changed'
export const MAX_RECENT = 12

export function readRecentGames() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(list) ? list.filter(g => g && g.id && g.name) : []
  } catch { return [] }
}

export function rememberRecentGame(game) {
  if (!game?.id || !game?.name) return
  const item = { id: game.id, name: game.name, image: game.images?.[0] || null, t: Date.now() }
  const list = [item, ...readRecentGames().filter(g => g.id !== game.id)].slice(0, MAX_RECENT)
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* sen espazo: non pasa nada */ }
  window.dispatchEvent(new Event(EVENT))
}

export function clearRecentGames() {
  try { localStorage.removeItem(KEY) } catch { /* nada */ }
  window.dispatchEvent(new Event(EVENT))
}

export function useRecentGames() {
  const [list, setList] = useState(readRecentGames)
  useEffect(() => {
    const update = () => setList(readRecentGames())
    window.addEventListener(EVENT, update)
    window.addEventListener('storage', update)
    return () => { window.removeEventListener(EVENT, update); window.removeEventListener('storage', update) }
  }, [])
  return list
}
