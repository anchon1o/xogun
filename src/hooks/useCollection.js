import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { GAME_LIST_COLUMNS } from './useGames'
import { tx } from '../i18n'
import { logLoanStart, logLoanEnd } from './useLoanHistory'
import { closeAcceptedLoans } from './useLoanRequests'
import { queueWishNotify } from '../lib/wishNotify'

export const COLLECTION_STATUSES = [
  { id: 'owned',    label: tx("Teño"),      emoji: '🎲', color: '#6ec87e' },
  { id: 'wishlist', label: tx("Quero ter"), emoji: '⭐', color: '#c8a96e' },
  { id: 'played',   label: tx("Xoguei"),   emoji: '✅', color: '#6e8dc8' },
  { id: 'favorite', label: tx("Favorito"), emoji: '❤️', color: '#c86e6e' },
]

export const VISIBILITY_OPTIONS = [
  { id: 'private', label: tx("Privada"),   emoji: '🔒' },
  { id: 'friends', label: tx("Só amigos"), emoji: '👥' },
  { id: 'public',  label: tx("Pública"),   emoji: '🌐' },
]

function announceChange(source) {
  window.dispatchEvent(new CustomEvent('xogun:collection-changed', { detail: { source } }))
}

export function useCollection(userId) {
  const [instanceId] = useState(() => Math.random().toString(36).slice(2))
  const [collection, setCollection] = useState([])
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    if (!userId) { setLoading(false); return }
    fetch()
    // Outra parte da app cambiou a colección (p. ex. a ficha): recargar
    const onChange = e => { if (e.detail?.source !== instanceId) fetch() }
    window.addEventListener('xogun:collection-changed', onChange)
    return () => window.removeEventListener('xogun:collection-changed', onChange)
  }, [userId]) // eslint-disable-line react-hooks/exhaustive-deps

  async function fetch() {
    setLoading(true)
    const { data } = await supabase
      .from('user_games')
      .select(`*, games(${GAME_LIST_COLUMNS})`)
      .eq('user_id', userId)
      .order('name', { foreignTable: 'games' })
    setCollection(data || [])
    setLoading(false)
  }

  async function addToCollection(gameId, status = 'owned', visibility = null) {
    const payload = { user_id: userId, game_id: gameId, status }
    if (visibility) payload.visibility = visibility
    const { data, error } = await supabase
      .from('user_games')
      .upsert(payload, { onConflict: 'user_id,game_id' })
      .select(`*, games(${GAME_LIST_COLUMNS})`).single()
    if (!error) {
      const before = collection.find(x => x.game_id === gameId)
      setCollection(c => [data, ...c.filter(x => x.game_id !== gameId)]); announceChange(instanceId)
      // Plan 19.2: avisar a quen o quere xogar
      if (status === 'owned' && before?.status !== 'owned') queueWishNotify(userId, gameId, data?.visibility)
    }
    return { error }
  }

  async function removeFromCollection(gameId) {
    const { error } = await supabase.from('user_games').delete().eq('user_id', userId).eq('game_id', gameId)
    if (!error) { setCollection(c => c.filter(x => x.game_id !== gameId)); announceChange(instanceId) }
    return { error }
  }

  async function updateEntry(gameId, updates) {
    const { data, error } = await supabase
      .from('user_games').update(updates).eq('user_id', userId).eq('game_id', gameId)
      .select(`*, games(${GAME_LIST_COLUMNS})`).single()
    if (!error) { setCollection(c => c.map(x => x.game_id === gameId ? data : x)); announceChange(instanceId) }
    return { error }
  }

  // Cambio en bloque (selección múltiple): o mesmo cambio en varias entradas propias nunha soa consulta
  async function updateMany(gameIds, updates) {
    if (!gameIds?.length) return { error: null }
    const { data, error } = await supabase
      .from('user_games').update(updates).eq('user_id', userId).in('game_id', gameIds)
      .select(`*, games(${GAME_LIST_COLUMNS})`)
    if (!error) {
      const byGame = new Map((data || []).map(d => [d.game_id, d]))
      if (updates.status === 'owned') {
        for (const d of data || []) {
          if (collection.find(x => x.game_id === d.game_id)?.status !== 'owned') queueWishNotify(userId, d.game_id, d.visibility)
        }
      }
      setCollection(c => c.map(x => byGame.get(x.game_id) || x))
      announceChange(instanceId)
    }
    return { error, count: data?.length || 0 }
  }

  async function removeMany(gameIds) {
    if (!gameIds?.length) return { error: null }
    const { error } = await supabase.from('user_games').delete().eq('user_id', userId).in('game_id', gameIds)
    if (!error) {
      const ids = new Set(gameIds)
      setCollection(c => c.filter(x => !ids.has(x.game_id)))
      announceChange(instanceId)
    }
    return { error }
  }

  // Préstamos: a quen (texto libre) e desde cando
  // e historial en game_loans (se a táboa existe)
  async function lendGame(gameId, toWhom) {
    const name = toWhom?.trim().slice(0, 60)
    const previous = collection.find(x => x.game_id === gameId)
    const at = new Date().toISOString()
    const res = await updateEntry(gameId, name ? { loaned_to: name, loaned_at: at } : { loaned_to: null, loaned_at: null })
    if (!res.error) {
      if (name) await logLoanStart(userId, gameId, name, at)
      else { await logLoanEnd(userId, gameId, previous); await closeAcceptedLoans(userId, gameId) }
    }
    return res
  }

  async function incrementPlayed(gameId) {
    const entry = collection.find(x => x.game_id === gameId)
    const times = (entry?.times_played || 0) + 1
    return updateEntry(gameId, { times_played: times })
  }

  async function decrementPlayed(gameId) {
    const entry = collection.find(x => x.game_id === gameId)
    const times = Math.max(0, (entry?.times_played || 0) - 1)
    return updateEntry(gameId, { times_played: times })
  }

  async function setVisibility(gameId, visibility) {
    return updateEntry(gameId, { visibility })
  }

  function getEntry(gameId) { return collection.find(x => x.game_id === gameId) }
  function hasGame(gameId)  { return !!getEntry(gameId) }

  const stats = {
    total:    collection.length,
    owned:    collection.filter(x => x.status === 'owned').length,
    wishlist: collection.filter(x => x.status === 'wishlist').length,
    played:   collection.filter(x => x.status === 'played').length,
    favorite: collection.filter(x => x.status === 'favorite').length,
    timesPlayed: collection.reduce((acc, x) => acc + (x.times_played || 0), 0),
    loaned:   collection.filter(x => x.loaned_to).length,
  }

  return {
    collection, loading, stats, refetch: fetch,
    addToCollection, removeFromCollection, updateEntry, updateMany, removeMany,
    incrementPlayed, decrementPlayed, setVisibility, getEntry, hasGame, lendGame,
  }
}
