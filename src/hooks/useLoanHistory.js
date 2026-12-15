import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

// Historial de préstamos (táboa game_loans, sql/cousas-13). Se a táboa non existe,
// todo segue funcionando: só non se garda nin se amosa o historial.

export const LONG_LOAN_DAYS = 30

export function daysSince(date) {
  if (!date) return 0
  return Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 86400000))
}

function announce() {
  window.dispatchEvent(new CustomEvent('xogun:loans-changed'))
}

// Préstamo novo: pecha calquera aberto (por se acaso) e abre outro
export async function logLoanStart(userId, gameId, toWhom, at) {
  try {
    await supabase.from('game_loans').update({ returned_at: at })
      .eq('user_id', userId).eq('game_id', gameId).is('returned_at', null)
    await supabase.from('game_loans').insert({ user_id: userId, game_id: gameId, loaned_to: toWhom, loaned_at: at })
    announce()
  } catch { /* sen táboa: non pasa nada */ }
}

// Devolto: pecha o préstamo aberto; se non había (préstamo de antes do historial), gárdao xa pechado
export async function logLoanEnd(userId, gameId, previous) {
  try {
    const now = new Date().toISOString()
    const { data, error } = await supabase.from('game_loans').update({ returned_at: now })
      .eq('user_id', userId).eq('game_id', gameId).is('returned_at', null).select('id')
    if (!error && !data?.length && previous?.loaned_to) {
      await supabase.from('game_loans').insert({
        user_id: userId, game_id: gameId, loaned_to: previous.loaned_to,
        loaned_at: previous.loaned_at || now, returned_at: now,
      })
    }
    announce()
  } catch { /* sen táboa */ }
}

// Préstamos dun xogo (gameId) ou de toda a colección (sen gameId), os máis recentes primeiro
export function useLoanHistory(userId, gameId = null) {
  const [loans, setLoans] = useState([])
  const [available, setAvailable] = useState(true)

  useEffect(() => {
    if (!userId) return
    let alive = true
    async function load() {
      let q = supabase.from('game_loans').select('*').eq('user_id', userId)
        .order('loaned_at', { ascending: false }).limit(gameId ? 20 : 200)
      if (gameId) q = q.eq('game_id', gameId)
      const { data, error } = await q
      if (!alive) return
      if (error) { setAvailable(false); setLoans([]) } else { setAvailable(true); setLoans(data || []) }
    }
    load()
    window.addEventListener('xogun:loans-changed', load)
    return () => { alive = false; window.removeEventListener('xogun:loans-changed', load) }
  }, [userId, gameId])

  return { loans, available }
}
