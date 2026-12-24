import { useState, useEffect } from 'react'

// Plan 34.2 «Orde da noite»: lista dos xogos escollidos en «Que xogamos?» para
// a quedada, gardada no dispositivo (como a sesión de Ferramentas). Non depende
// da sesión: «Nova sesión» non a borra; caduca ás 24 h sen uso.
//   { games: [{ id, name, images, mins }], players: [nome], done: [id], touchedAt }
const KEY = 'xogun.night'
const EVENT = 'xogun:night-changed'
const MAX_AGE_MS = 24 * 60 * 60 * 1000

export function loadNight() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (!raw || !Array.isArray(raw.games) || !raw.games.length) return null
    if (Date.now() - (raw.touchedAt || 0) > MAX_AGE_MS) return null
    return { players: [], done: [], ...raw }
  } catch { return null }
}

function save(night) {
  try {
    if (!night || !night.games.length) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, JSON.stringify({ ...night, touchedAt: Date.now() }))
  } catch { /* sen almacenamento */ }
  window.dispatchEvent(new Event(EVENT))
}

/** Nova orde (substitúe a anterior). games: obxectos de xogo; players: nomes (pode ir baleiro). */
export function setNight(games, players = []) {
  const seen = new Set()
  const list = games.filter(g => g?.id && !seen.has(g.id) && seen.add(g.id))
    .map(g => ({ id: g.id, name: g.name, images: (g.images || []).slice(0, 1), mins: g.mins || null }))
  save({ games: list, players: players.filter(Boolean), done: [] })
}

export function clearNight() { save(null) }

function update(fn) {
  const night = loadNight()
  if (!night) return
  save(fn(night))
}

export function setNightDone(gameId, done = true) {
  if (!gameId) return
  update(n => {
    if (!n.games.some(g => g.id === gameId)) return n
    const s = new Set(n.done)
    done ? s.add(gameId) : s.delete(gameId)
    return { ...n, done: [...s] }
  })
}

export function removeNightGame(gameId) {
  update(n => ({ ...n, games: n.games.filter(g => g.id !== gameId), done: n.done.filter(id => id !== gameId) }))
}

/** Sobe un xogo unha posición. */
export function moveNightGameUp(gameId) {
  update(n => {
    const i = n.games.findIndex(g => g.id === gameId)
    if (i <= 0) return n
    const games = [...n.games]
    ;[games[i - 1], games[i]] = [games[i], games[i - 1]]
    return { ...n, games }
  })
}

/** Primeiro xogo da orde aínda sen xogar (ou null). */
export function nextNightGame(night) {
  if (!night) return null
  const done = new Set(night.done)
  return night.games.find(g => !done.has(g.id)) || null
}

export function useNight() {
  const [night, setState] = useState(loadNight)
  useEffect(() => {
    const h = () => setState(loadNight())
    const onStorage = e => { if (e.key === KEY) h() }
    window.addEventListener(EVENT, h)
    window.addEventListener('storage', onStorage)
    return () => { window.removeEventListener(EVENT, h); window.removeEventListener('storage', onStorage) }
  }, [])
  return night
}
