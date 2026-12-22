// Quen empezou cada partida da quedada (Plan 25.2).
// Gárdase dentro da sesión de Ferramentas (xogun.tool.<sessionId>.first.starters),
// así «Nova sesión» bórrao e «Outra partida» no Marcador non. Sincronízase
// entre ferramentas abertas á vez cun evento.
import { useState, useEffect, useCallback } from 'react'
import { useGameSession } from '../contexts/GameSessionContext'

const EVENT = 'xogun:starters-changed'
// Volver xirar a ruleta pouco despois corrixe a última (non é outra partida)
const RESPIN_MS = 3 * 60 * 1000

const keyFor = sid => `xogun.tool.${sid || 'libre'}.first.starters`

function read(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || 'null')
    return Array.isArray(raw?.v) ? raw.v : []
  } catch { return [] }
}

export function useStarters() {
  const session = useGameSession()
  const key = keyFor(session?.sessionId)
  const [starters, setStarters] = useState(() => read(key))

  useEffect(() => {
    setStarters(read(key))
    const sync = () => setStarters(read(key))
    window.addEventListener(EVENT, sync)
    return () => window.removeEventListener(EVENT, sync)
  }, [key])

  const save = useCallback(list => {
    try { localStorage.setItem(key, JSON.stringify({ v: list, t: Date.now() })) } catch { /* sen almacenamento */ }
    setStarters(list)
    window.dispatchEvent(new Event(EVENT))
  }, [key])

  const addStarter = useCallback((player, { replaceRecent = true } = {}) => {
    if (!player) return
    const list = read(key)
    const last = list[list.length - 1]
    const entry = { id: player.id, name: player.name, at: Date.now() }
    if (replaceRecent && last && Date.now() - (last.at || 0) < RESPIN_MS) list[list.length - 1] = entry
    else list.push(entry)
    save(list.slice(-50))
  }, [key, save])

  const undoLast = useCallback(() => save(read(key).slice(0, -1)), [key, save])
  const clear = useCallback(() => save([]), [save])

  return { starters, addStarter, undoLast, clear }
}

// Os que aínda non empezaron nesta volta (cando empezaron todos, volta nova)
export function notYetStarted(players, starters) {
  const n = players.length
  if (!n) return []
  const ids = new Set(players.map(p => p.id))
  const valid = starters.filter(s => ids.has(s.id))
  const recent = valid.slice(valid.length - (valid.length % n || (valid.length ? n : 0)))
  const left = players.filter(p => !recent.some(s => s.id === p.id))
  return left.length ? left : players
}

// O seguinte en orde da sesión despois de quen empezou a última
export function nextInOrder(players, starters) {
  if (!players.length) return null
  const last = starters[starters.length - 1]
  const i = last ? players.findIndex(p => p.id === last.id) : -1
  return players[(i + 1) % players.length]
}
