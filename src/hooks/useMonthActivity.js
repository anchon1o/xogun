import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { matchDate } from '../lib/matchPeriod'

// Plan 48.2: partidas rematadas deste mes (gardadas por min ou nas que xoguei),
// contadas pola data da partida en hora local. null mentres carga ou se falla.
export function useMonthMatches(userId) {
  const [count, setCount] = useState(null)

  useEffect(() => {
    if (!userId) return
    let cancel = false
    ;(async () => {
      const now = new Date()
      const start = new Date(now.getFullYear(), now.getMonth(), 1)
      // Marxe de 40 días en created_at: unha partida pódese gardar despois de xogala
      const since = new Date(start.getTime() - 40 * 86400000).toISOString()
      const { data: mp } = await supabase.from('match_players').select('match_id').eq('user_id', userId)
      const played = [...new Set((mp || []).map(r => r.match_id))].slice(0, 300)
      let q = supabase.from('matches')
        .select('id, status, finished_at, started_at, planned_at, created_at')
        .eq('status', 'finished').gte('created_at', since).limit(500)
      q = played.length ? q.or(`created_by.eq.${userId},id.in.(${played.join(',')})`) : q.eq('created_by', userId)
      const { data, error } = await q
      if (cancel || error) return
      const n = (data || []).filter(m => {
        const d = matchDate(m)
        return d && d >= start && d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      }).length
      setCount(n)
    })()
    return () => { cancel = true }
  }, [userId])

  return count
}

// Xogos que entraron este mes na colección como «Teño»/favorito (created_at da fila)
export function newThisMonth(collection) {
  const now = new Date()
  return collection.filter(x => {
    if (!['owned', 'favorite'].includes(x.status) || !x.created_at) return false
    const d = new Date(x.created_at)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  }).length
}
