import { useState, useEffect, useRef } from 'react'
import { useGameSession } from '../contexts/GameSessionContext'

// Como useState, pero o valor gárdase no dispositivo dentro da sesión de partida actual.
// Ao recargar, bloquear o móbil ou cambiar de ferramenta, todo segue onde estaba.
// "Nova sesión" bórrao (ver clearToolStates en GameSessionContext).
const MAX_AGE_MS = 24 * 60 * 60 * 1000

function read(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || 'null')
    if (!raw || Date.now() - raw.t > MAX_AGE_MS) return undefined
    return raw.v
  } catch { return undefined }
}

function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify({ v: value, t: Date.now() })) } catch { /* cheo ou bloqueado */ }
}

const resolve = initial => (typeof initial === 'function' ? initial() : initial)

export function useToolState(name, initial) {
  const session = useGameSession()
  const storageKey = `xogun.tool.${session?.sessionId || 'libre'}.${name}`
  const [value, setValue] = useState(() => {
    const stored = read(storageKey)
    return stored === undefined ? resolve(initial) : stored
  })

  // Se cambia a sesión, carga o estado desa sesión (ou o inicial)
  const keyRef = useRef(storageKey)
  useEffect(() => {
    if (keyRef.current === storageKey) return
    keyRef.current = storageKey
    const stored = read(storageKey)
    setValue(stored === undefined ? resolve(initial) : stored)
  }, [storageKey]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { write(storageKey, value) }, [storageKey, value])

  return [value, setValue]
}

// Lugares de xogadores: mantén o que xa había de cada un (puntos, recursos…) cando
// a sesión cambia ou se recarga, e só engade ou quita os que entran ou saen.
export function mergePlayers(prev, sessionPlayers, makeNew) {
  return sessionPlayers.map((sp, i) => {
    const old = prev.find(p => p.id === sp.id)
    return old ? { ...old, name: sp.name, color: sp.color || old.color } : makeNew(sp, i)
  })
}
