import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

// Lista «Quero xogar» (táboa play_wishes, sql/cousas-14). Cada persoa marca os xogos que lle
// apetece xogar, sexan seus ou non. Se a táboa non existe, o botón non se amosa e nada falla.

function announce() {
  window.dispatchEvent(new CustomEvent('xogun:wishes-changed'))
}

// Os meus «Quero xogar»: conxunto de game_id e función para marcar/desmarcar
export function useMyPlayWishes(userId) {
  const [ids, setIds] = useState(() => new Set())
  const [available, setAvailable] = useState(false)

  useEffect(() => {
    if (!userId) return
    let alive = true
    async function load() {
      const { data, error } = await supabase.from('play_wishes').select('game_id').eq('user_id', userId)
      if (!alive) return
      if (error) { setAvailable(false); setIds(new Set()) }
      else { setAvailable(true); setIds(new Set((data || []).map(r => r.game_id))) }
    }
    load()
    window.addEventListener('xogun:wishes-changed', load)
    return () => { alive = false; window.removeEventListener('xogun:wishes-changed', load) }
  }, [userId])

  const toggle = useCallback(async gameId => {
    if (!userId) return { error: true }
    const had = ids.has(gameId)
    // Cambio ao momento; se falla, vólvese atrás
    setIds(prev => { const s = new Set(prev); had ? s.delete(gameId) : s.add(gameId); return s })
    const { error } = had
      ? await supabase.from('play_wishes').delete().eq('user_id', userId).eq('game_id', gameId)
      : await supabase.from('play_wishes').insert({ user_id: userId, game_id: gameId })
    if (error) setIds(prev => { const s = new Set(prev); had ? s.add(gameId) : s.delete(gameId); return s })
    else announce()
    return { error, wished: !had }
  }, [userId, ids])

  return { wishedIds: ids, available, toggle }
}

// «Quero xogar» dunha lista de persoas: { game_id: [user_id, …] }
export async function fetchPlayWishes(userIds) {
  if (!userIds?.length) return {}
  try {
    const { data, error } = await supabase.from('play_wishes').select('user_id, game_id').in('user_id', userIds)
    if (error) return {}
    const byGame = {}
    for (const r of data || []) (byGame[r.game_id] ||= []).push(r.user_id)
    return byGame
  } catch { return {} }
}
