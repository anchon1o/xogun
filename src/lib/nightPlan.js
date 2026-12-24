import { useState, useEffect } from 'react'

// Plan 34.2 «Orde da noite»: lista dos xogos escollidos en «Que xogamos?» para
// a quedada, gardada no dispositivo (como a sesión de Ferramentas). Non depende
// da sesión: «Nova sesión» non a borra; caduca ás 24 h sen uso.
//   { games: [{ id, name, images, mins }], players: [nome], done: [id], touchedAt,
//     results: { [gameId]: [{ winners: [nome], mins, matchId, at }] } }   (35.1: partidas gardadas no Marcador)
const KEY = 'xogun.night'
const EVENT = 'xogun:night-changed'
const MAX_AGE_MS = 24 * 60 * 60 * 1000

export function loadNight() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (!raw || !Array.isArray(raw.games) || !raw.games.length) return null
    if (Date.now() - (raw.touchedAt || 0) > MAX_AGE_MS) return null
    return { players: [], done: [], ...raw, results: raw.results && typeof raw.results === 'object' ? raw.results : {} }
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
  save({ games: list, players: players.filter(Boolean), done: [], results: {} })
}

export function clearNight() { save(null) }

function update(fn) {
  const night = loadNight()
  if (!night) return
  save(fn(night))
}

/**
 * Marca (ou desmarca) un xogo como xogado. `result` (opcional, desde o Marcador):
 * { winners, mins, matchId } → engádese ás partidas dese xogo na noite (35.1).
 * Desmarcar a man borra as partidas apuntadas dese xogo.
 */
export function setNightDone(gameId, done = true, result = null) {
  if (!gameId) return
  update(n => {
    if (!n.games.some(g => g.id === gameId)) return n
    const s = new Set(n.done)
    const results = { ...n.results }
    if (done) {
      s.add(gameId)
      if (result) {
        const prev = (results[gameId] || []).filter(r => !result.matchId || r.matchId !== result.matchId)
        results[gameId] = [...prev, {
          winners: (result.winners || []).filter(Boolean),
          mins: Number.isFinite(result.mins) && result.mins > 0 ? result.mins : null,
          matchId: result.matchId || null,
          at: Date.now(),
        }]
      }
    } else {
      s.delete(gameId)
      delete results[gameId]
    }
    return { ...n, done: [...s], results }
  })
}

/**
 * Resumo da noite (35.1): partidas apuntadas na orde en que se xogaron, tempo
 * total (só as que teñen duración) e vitorias por persoa (agrupadas polo nome
 * sen maiúsculas; amósase o primeiro nome visto).
 */
export function nightSummary(night) {
  if (!night) return { plays: [], totalMins: 0, wins: [], doneCount: 0 }
  const names = Object.fromEntries(night.games.map(g => [g.id, g.name]))
  const plays = []
  for (const [gameId, list] of Object.entries(night.results || {})) {
    if (!names[gameId]) continue
    for (const r of list || []) plays.push({ ...r, gameId, gameName: names[gameId] })
  }
  plays.sort((a, b) => (a.at || 0) - (b.at || 0))
  const totalMins = plays.reduce((t, p) => t + (p.mins || 0), 0)
  const byName = new Map()
  for (const p of plays) {
    for (const w of p.winners || []) {
      const k = w.trim().toLowerCase()
      if (!k) continue
      const cur = byName.get(k) || { name: w.trim(), count: 0 }
      cur.count++
      byName.set(k, cur)
    }
  }
  const wins = [...byName.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  const doneSet = new Set(night.done)
  return { plays, totalMins, wins, doneCount: night.games.filter(g => doneSet.has(g.id)).length }
}

export function removeNightGame(gameId) {
  update(n => {
    const results = { ...n.results }
    delete results[gameId]
    return { ...n, games: n.games.filter(g => g.id !== gameId), done: n.done.filter(id => id !== gameId), results }
  })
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
