import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export function useGameOwners(gameId) {
  const [owners, setOwners] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!gameId) { setLoading(false); return }
    fetch()
  }, [gameId])

  async function fetch() {
    setLoading(true)
    // Plan 30.2: nota da copia (copy_note, copy_note_shared); se a base non ten as columnas, repítese sen elas
    const base = 'status, personal_rating, loaned_to, profiles(id, display_name, avatar_id, avatar_color)'
    let { data, error } = await supabase
      .from('user_games')
      .select(`${base}, copy_note, copy_note_shared`)
      .eq('game_id', gameId)
    if (error) ({ data } = await supabase.from('user_games').select(base).eq('game_id', gameId))
    setOwners((data || []).filter(o => o.profiles))
    setLoading(false)
  }

  return { owners, loading }
}
