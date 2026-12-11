import { createContext, useContext, useState, useCallback, useEffect } from 'react'

/**
 * Sesión de partida compartida entre todas as ferramentas.
 * Gárdase no dispositivo (localStorage) para que un bloqueo do móbil,
 * unha recarga ou cambiar de ferramenta non borren a partida.
 * Caduca ás 18 horas sen uso.
 *
 * sessionId: identificador da sesión (as ferramentas gardan o seu estado baixo el)
 * players: [{ id, name, color, userId? }]
 * game: { id, name, images } | null
 * startedAt: ms de cando se empezou a sesión (para a duración da partida)
 */
const GameSessionContext = createContext(null)

const PLAYER_COLORS = ['#c8a96e', '#6e8dc8', '#6ec87e', '#c86e6e', '#c86ec8', '#6ec8c8', '#c8b46e', '#8e6ec8']
const STORAGE_KEY = 'xogun.session'
const TOOL_PREFIX = 'xogun.tool.'
const MAX_AGE_MS = 18 * 60 * 60 * 1000

function loadSession() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    if (!raw || Date.now() - (raw.touchedAt || 0) > MAX_AGE_MS) return null
    return raw
  } catch { return null }
}

export function clearToolStates() {
  try {
    Object.keys(localStorage).filter(k => k.startsWith(TOOL_PREFIX)).forEach(k => localStorage.removeItem(k))
  } catch { /* sen almacenamento */ }
}

export function GameSessionProvider({ children }) {
  const saved = loadSession()
  const [sessionId, setSessionId]   = useState(saved?.sessionId || null)
  const [game, setGame]             = useState(saved?.game || null)
  const [players, setPlayers]       = useState(saved?.players || [])
  const [scoreTemplate, setScoreTemplate] = useState(saved?.scoreTemplate || null)
  const [startedAt, setStartedAt]   = useState(saved?.startedAt || null)

  useEffect(() => {
    try {
      if (!players.length && !game) localStorage.removeItem(STORAGE_KEY)
      else localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessionId, game, players, scoreTemplate, startedAt, touchedAt: Date.now() }))
    } catch { /* sen almacenamento */ }
  }, [sessionId, game, players, scoreTemplate, startedAt])

  const startSession = useCallback((gameData, playerNames, template = null) => {
    clearToolStates()
    setSessionId(crypto.randomUUID())
    setGame(gameData || null)
    setPlayers(playerNames.map((name, i) => ({
      id: crypto.randomUUID(),
      name,
      color: PLAYER_COLORS[i % PLAYER_COLORS.length],
    })))
    setScoreTemplate(template)
    setStartedAt(Date.now())
  }, [])

  const clearSession = useCallback(() => {
    clearToolStates()
    setSessionId(null)
    setGame(null)
    setPlayers([])
    setScoreTemplate(null)
    setStartedAt(null)
  }, [])

  const updatePlayer = useCallback((id, updates) => {
    setPlayers(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p))
  }, [])

  const addPlayer = useCallback((name) => {
    setPlayers(prev => [...prev, { id: crypto.randomUUID(), name, color: PLAYER_COLORS[prev.length % PLAYER_COLORS.length] }])
  }, [])

  const removePlayer = useCallback((id) => {
    setPlayers(prev => prev.filter(p => p.id !== id))
  }, [])

  const hasActiveSession = players.length > 0

  return (
    <GameSessionContext.Provider value={{
      sessionId, game, players, hasActiveSession, scoreTemplate, startedAt,
      startSession, clearSession, updatePlayer, addPlayer, removePlayer,
    }}>
      {children}
    </GameSessionContext.Provider>
  )
}

export const useGameSession = () => useContext(GameSessionContext)
