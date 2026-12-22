import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { tx } from '../i18n'

// Valoración dun xogo: media de Xōgun, número de votos, a miña nota e as dos demais.
// Calquera membro pode valorar calquera xogo (1 a 10), aínda que non o teña.
export function useGameRating(gameId, userId) {
  const [ratings, setRatings] = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!gameId) { setLoading(false); return }
    setLoading(true)
    const { data } = await supabase
      .from('game_ratings')
      .select('user_id, rating, comment, updated_at, profiles(display_name, email, avatar_color)')
      .eq('game_id', gameId)
      .order('updated_at', { ascending: false })
    setRatings(data || [])
    setLoading(false)
  }, [gameId])

  useEffect(() => { fetch() }, [fetch])

  const count = ratings.length
  const avg = count ? Math.round(ratings.reduce((a, r) => a + r.rating, 0) / count * 10) / 10 : null
  const mine = ratings.find(r => r.user_id === userId) || null

  async function rate(value) {
    if (!userId || !gameId) return { error: tx("Sen sesión") }
    const { error } = await supabase
      .from('game_ratings')
      .upsert({ user_id: userId, game_id: gameId, rating: value }, { onConflict: 'user_id,game_id' })
    if (!error) { fetch(); notifyRatingsChanged() }
    return { error }
  }

  async function clear() {
    if (!userId || !gameId) return { error: tx("Sen sesión") }
    const { error } = await supabase.from('game_ratings').delete().eq('user_id', userId).eq('game_id', gameId)
    if (!error) { fetch(); notifyRatingsChanged() }
    return { error }
  }

  return { avg, count, mine, ratings, loading, rate, clear, refetch: fetch }
}

// ── Medias de todos os xogos (para tarxetas, listas e ordenar) ──
const listeners = new Set()
function notifyRatingsChanged() { listeners.forEach(fn => fn()) }

// Gardar a nota dun xogo sen o hook (Marcador e Inicio, Plan 22)
export async function rateGame(userId, gameId, value) {
  if (!userId || !gameId) return { error: tx("Sen sesión") }
  const { error } = await supabase
    .from('game_ratings')
    .upsert({ user_id: userId, game_id: gameId, rating: value }, { onConflict: 'user_id,game_id' })
  if (!error) notifyRatingsChanged()
  return { error }
}

export function useRatingStats() {
  const [stats, setStats] = useState({})

  const fetch = useCallback(async () => {
    const { data } = await supabase.from('game_rating_stats').select('game_id, avg_rating, ratings_count')
    const map = {}
    for (const r of data || []) map[r.game_id] = { avg: Number(r.avg_rating), count: r.ratings_count }
    setStats(map)
  }, [])

  useEffect(() => {
    fetch()
    listeners.add(fetch)
    return () => listeners.delete(fetch)
  }, [fetch])

  return stats
}
