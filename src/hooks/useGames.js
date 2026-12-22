import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

// Busca sen acentos nin maiúsculas: "azul" atopa "Azúl", "cabanas" atopa "Cabañas"
export const normalizeText = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()

// Plan 14.2: as listas (catálogo, colección, grupos, listas, recomendacións…) piden só estas columnas.
// A descrición e as explicacións nos dous idiomas (~80 % do peso do catálogo) cárganse ao abrir a ficha
// ou o formulario (useFullGame / fetchFullGame). Se se engade unha columna a `games` que se amose
// nas tarxetas ou filtros, hai que poñela aquí.
export const GAME_LIST_COLUMNS = 'id, bgg_id, name, publisher, designer, artists, year_published, min_players, max_players, recommended_players, min_duration, max_duration, age, complexity, bgg_rating, languages, images, videos, rules_url, category_ids, mechanic_ids, added_by, approved, approved_by, approved_at, created_at, sleeves, base_game_id'
const GAME_DETAIL_COLUMNS = 'description, guide_theme, guide_goal, guide_setup, guide_turn, guide_end, guide_tips, guide_layout, guide_images, guide_updated_by, guide_updated_at, guide_theme_es, guide_goal_es, guide_setup_es, guide_turn_es, guide_end_es, guide_tips_es, guide_layout_es'

// Ten xa a descrición e as explicacións? (as filas de select('*') si; as das listas non)
export function isFullGame(g) { return !g || 'guide_goal' in g }

// Completa un xogo das listas cos campos da ficha. Gárdaos no propio obxecto, así a segunda vez é inmediato.
export async function fetchFullGame(game) {
  if (isFullGame(game)) return { data: game, error: null }
  const { data, error } = await supabase.from('games').select(GAME_DETAIL_COLUMNS).eq('id', game.id).maybeSingle()
  if (error || !data) return { data: game, error: error || new Error('not found') }
  Object.assign(game, data)
  return { data: game, error: null }
}

// Para a ficha: devolve o xogo (completo cando chega) e se aínda está cargando
export function useFullGame(game) {
  const [, setTick] = useState(0)
  const [failed, setFailed] = useState(false)
  const full = isFullGame(game)
  useEffect(() => {
    if (full) return
    let cancel = false
    fetchFullGame(game).then(({ error }) => { if (!cancel) { if (error) setFailed(true); setTick(t => t + 1) } })
    return () => { cancel = true }
  }, [game?.id, full]) // eslint-disable-line react-hooks/exhaustive-deps
  return { game, loading: !isFullGame(game) && !failed, failed }
}

export function useGames(filters = {}) {
  const [games, setGames]   = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError]   = useState(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    let query = supabase.from('games').select(GAME_LIST_COLUMNS).eq('approved', true).order('name')

    if (filters.players)    query = query.lte('min_players', filters.players).gte('max_players', filters.players)
    if (filters.maxDuration) query = query.lte('min_duration', filters.maxDuration)
    if (filters.category)   query = query.contains('category_ids', [filters.category])
    if (filters.mechanic)   query = query.contains('mechanic_ids', [filters.mechanic])

    const { data, error } = await query
    if (error) setError(error.message)
    else {
      const q = normalizeText(filters.search)
      setGames(q ? (data || []).filter(g => normalizeText(g.name).includes(q)) : (data || []))
    }
    setLoading(false)
  }, [JSON.stringify(filters)])

  useEffect(() => { fetch() }, [fetch])

  async function addGame(game) {
    const { data, error } = await supabase.from('games').insert(game).select().single()
    return { data, error }
  }

  async function updateGame(id, updates) {
    const { data, error } = await supabase.from('games').update(updates).eq('id', id).select().single()
    if (!error) setGames(g => g.map(x => x.id === id ? { ...x, ...data } : x))
    return { error }
  }

  async function deleteGame(id) {
    const { error } = await supabase.from('games').delete().eq('id', id)
    if (!error) setGames(g => g.filter(x => x.id !== id))
    return { error }
  }

  async function approveGame(id, approverId) {
    return updateGame(id, { approved: true, approved_by: approverId, approved_at: new Date().toISOString() })
  }

  async function checkDuplicate(name, bggId) {
    let query = supabase.from('games').select('id, name, bgg_id, approved')
    if (bggId) query = query.eq('bgg_id', bggId)
    else query = query.ilike('name', name.trim())
    const { data } = await query.limit(1)
    return data?.[0] || null
  }

  return { games, loading, error, refetch: fetch, addGame, updateGame, deleteGame, approveGame, checkDuplicate }
}

export function usePendingGames() {
  const [games, setGames]     = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { fetch() }, [])

  async function fetch() {
    setLoading(true)
    const { data } = await supabase.from('games').select('*, profiles!added_by(display_name)').eq('approved', false).order('created_at')
    setGames(data || [])
    setLoading(false)
  }

  return { games, loading, refetch: fetch }
}
