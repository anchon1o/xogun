import { useEffect, useState } from 'react'
import { fetchGuideIds, hasVideo } from './missingGuides'

/**
 * Plan 43.1 · Faltan datos. Que lle falta a un xogo da colección para estar completo:
 * - 'cover'    sen portada (`images` baleiro)
 * - 'players'  sen mínimo ou máximo de xogadores
 * - 'duration' sen ningunha duración (mínima nin máxima)
 * - 'guide'    sen explicación «Como se xoga» (aproximación: `guide_goal`, igual ca 40.1) nin vídeo;
 *              só se se coñecen os ids con explicación (`guideIds`, null mentres carga)
 */
export function hasCover(game) {
  return Array.isArray(game?.images) && game.images.some(Boolean)
}

export function missingOf(game, guideIds) {
  if (!game) return []
  const out = []
  if (!hasCover(game)) out.push('cover')
  if (!(game.min_players > 0) || !(game.max_players > 0)) out.push('players')
  if (!(game.min_duration > 0) && !(game.max_duration > 0)) out.push('duration')
  if (guideIds && !guideIds.has(game.id) && !hasVideo(game)) out.push('guide')
  return out
}

// Filtro: 'any' (calquera), 'cover', 'info' (xogadores ou duración) ou 'guide'
export function matchesMissing(kinds, filter) {
  if (!kinds.length) return false
  if (filter === 'info') return kinds.includes('players') || kinds.includes('duration')
  if (filter === 'cover' || filter === 'guide') return kinds.includes(filter)
  return true
}

// Ids con explicación: cache en memoria (id → true/false) para non preguntar outra vez
const known = new Map()
const listeners = new Set()

// Tras gardar a ficha, volver preguntar por ese xogo
export function forgetGuideId(id) {
  if (!id) return
  known.delete(id)
  listeners.forEach(fn => fn())
}

/** Set cos ids (dos pedidos) que teñen explicación; null mentres carga ou se falla. */
export function useGuideIds(ids, enabled = true) {
  const key = enabled ? [...new Set(ids)].filter(Boolean).sort().join(',') : ''
  const [state, setState] = useState(null)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const fn = () => setTick(t => t + 1)
    listeners.add(fn)
    return () => { listeners.delete(fn) }
  }, [])
  useEffect(() => {
    if (!key) { setState(null); return }
    const list = key.split(',')
    const build = () => new Set(list.filter(id => known.get(id)))
    const todo = list.filter(id => !known.has(id))
    if (!todo.length) { setState(build()); return }
    let alive = true
    fetchGuideIds(todo).then(found => {
      if (!alive) return
      if (!found) { setState(null); return }
      todo.forEach(id => known.set(id, found.has(id)))
      setState(build())
    })
    return () => { alive = false }
  }, [key, tick])
  return state
}
