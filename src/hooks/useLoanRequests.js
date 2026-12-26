import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { notifyUser } from './useNotifications'
import { logLoanStart, logLoanEnd } from './useLoanHistory'
import { tx } from '../i18n'
import { gameLink } from '../lib/links'

// Plan 20.1–20.2: pedir un xogo prestado (táboa loan_requests, sql/cousas-20).
// pending → accepted (o dono o marca como prestado na súa colección) → returned (o dono
// toca «Devolto»), ou pending → declined / cancelled. Sen a táboa, nada disto se amosa.

const EVENT = 'xogun:loan-requests-changed'
function announce() { window.dispatchEvent(new CustomEvent(EVENT)) }

// Peticións miñas (feitas ou recibidas) que seguen abertas ou aceptadas
export function useLoanRequests(userId) {
  const [requests, setRequests] = useState([])
  const [available, setAvailable] = useState(false)

  useEffect(() => {
    if (!userId) return
    let alive = true
    async function load() {
      const { data, error } = await supabase.from('loan_requests')
        .select('*, games(id, name, images)')
        .or(`owner_id.eq.${userId},requester_id.eq.${userId}`)
        .in('status', ['pending', 'accepted'])
        .order('created_at', { ascending: false }).limit(100)
      if (!alive) return
      if (error) { setAvailable(false); setRequests([]); return }
      const ids = [...new Set((data || []).flatMap(r => [r.owner_id, r.requester_id]))].filter(id => id !== userId)
      const { data: people } = ids.length
        ? await supabase.from('profiles').select('id, display_name, avatar_id, avatar_color').in('id', ids)
        : { data: [] }
      if (!alive) return
      const byId = Object.fromEntries((people || []).map(p => [p.id, p]))
      setAvailable(true)
      setRequests((data || []).map(r => ({ ...r, owner: byId[r.owner_id], requester: byId[r.requester_id] })))
    }
    load()
    window.addEventListener(EVENT, load)
    window.addEventListener('focus', load)
    return () => { alive = false; window.removeEventListener(EVENT, load); window.removeEventListener('focus', load) }
  }, [userId])

  return {
    available,
    requests,
    received: requests.filter(r => r.owner_id === userId && r.status === 'pending'),
    sent: requests.filter(r => r.requester_id === userId && r.status === 'pending'),
    borrowed: requests.filter(r => r.requester_id === userId && r.status === 'accepted'),
    // Plan 21.2: quen o ten di que xa mo devolveu e falta que eu o confirme
    returnClaims: requests.filter(r => r.owner_id === userId && r.status === 'accepted' && r.return_claimed_at),
  }
}

export async function requestLoan({ gameId, gameName, ownerId, requesterId, requesterName, note }) {
  const { error } = await supabase.from('loan_requests').insert({
    game_id: gameId, owner_id: ownerId, requester_id: requesterId,
    note: note?.trim().slice(0, 200) || null,
  })
  if (error) return { error, duplicate: error.code === '23505' }
  announce()
  try {
    await notifyUser(ownerId, {
      type: 'loan_request',
      title: tx("{0} pídeche prestado {1}", requesterName || tx("Alguén"), gameName),
      body: note?.trim() || tx("Respóndelle desde o Inicio."),
      link: '/?prestamos=1',
    })
  } catch { /* o aviso non é imprescindible */ }
  return { error: null }
}

// O dono acepta: a petición pasa a aceptada e o xogo queda prestado na súa colección
export async function acceptLoanRequest(req, ownerName) {
  const now = new Date().toISOString()
  const name = (req.requester?.display_name || tx("Alguén")).slice(0, 60)
  const { error } = await supabase.from('loan_requests')
    .update({ status: 'accepted', answered_at: now }).eq('id', req.id).eq('status', 'pending')
  if (error) return { error }
  const { error: e2 } = await supabase.from('user_games')
    .update({ loaned_to: name, loaned_at: now }).eq('user_id', req.owner_id).eq('game_id', req.game_id)
  if (!e2) await logLoanStart(req.owner_id, req.game_id, name, now)
  window.dispatchEvent(new CustomEvent('xogun:collection-changed', { detail: {} }))
  announce()
  try {
    await notifyUser(req.requester_id, {
      type: 'loan_accepted',
      title: tx("{0} préstache {1}", ownerName || tx("Alguén"), req.games?.name || ''),
      body: tx("Quedade para pasalo. Sae no Inicio en «Que me prestaron»."),
      link: '/?prestamos=1',
    })
  } catch { /* sen aviso */ }
  return { error: e2 || null }
}

export async function declineLoanRequest(req, ownerName) {
  const { error } = await supabase.from('loan_requests')
    .update({ status: 'declined', answered_at: new Date().toISOString() }).eq('id', req.id).eq('status', 'pending')
  if (error) return { error }
  announce()
  try {
    await notifyUser(req.requester_id, {
      type: 'loan_declined',
      title: tx("{0} non pode prestarche {1} agora", ownerName || tx("Alguén"), req.games?.name || ''),
      body: tx("Proba noutro momento ou pídeo a outra persoa que o teña."),
      // A ficha: alí está «Pedirllo prestado» co resto de persoas que o teñen
      link: req.game_id ? gameLink(req.game_id) : '/',
    })
  } catch { /* sen aviso */ }
  return { error: null }
}

export async function cancelLoanRequest(req) {
  const { error } = await supabase.from('loan_requests')
    .update({ status: 'cancelled', answered_at: new Date().toISOString() }).eq('id', req.id).eq('status', 'pending')
  if (!error) announce()
  return { error }
}

// O dono marca «Devolto»: péchanse as peticións aceptadas dese xogo
export async function closeAcceptedLoans(ownerId, gameId) {
  try {
    const { data } = await supabase.from('loan_requests')
      .update({ status: 'returned', returned_at: new Date().toISOString() })
      .eq('owner_id', ownerId).eq('game_id', gameId).eq('status', 'accepted').select('id')
    if (data?.length) announce()
  } catch { /* sen táboa */ }
}

// Plan 21.2 (sql/cousas-21): quen ten o xogo avisa «Xa o devolvín»; o dono confírmao.
// Vai por unha función porque a RLS non deixa a quen pediu tocar unha petición aceptada.
export async function claimLoanReturn(req, myName) {
  const { data, error } = await supabase.rpc('claim_loan_return', { p_id: req.id })
  if (error || data === false) return { error: error || new Error('not-claimed') }
  announce()
  try {
    await notifyUser(req.owner_id, {
      type: 'loan_return',
      title: tx("{0} di que xa che devolveu {1}", myName || tx("Alguén"), req.games?.name || ''),
      body: tx("Confírmao no Inicio cun toque."),
      link: '/?prestamos=1',
    })
  } catch { /* sen aviso */ }
  return { error: null }
}

// O dono confirma: o xogo volve á súa colección (sen prestar) e péchase o préstamo
export async function confirmLoanReturn(req) {
  const { error } = await supabase.from('user_games')
    .update({ loaned_to: null, loaned_at: null }).eq('user_id', req.owner_id).eq('game_id', req.game_id)
  if (error) return { error }
  await logLoanEnd(req.owner_id, req.game_id, null)
  await closeAcceptedLoans(req.owner_id, req.game_id)
  window.dispatchEvent(new CustomEvent('xogun:collection-changed', { detail: {} }))
  announce()
  return { error: null }
}

// O dono aínda non o ten: quítase o aviso e avísase a quen o tiña
export async function denyLoanReturn(req, ownerName) {
  const { error } = await supabase.from('loan_requests')
    .update({ return_claimed_at: null }).eq('id', req.id).eq('status', 'accepted')
  if (error) return { error }
  announce()
  try {
    await notifyUser(req.requester_id, {
      type: 'loan_declined',
      title: tx("{0} aínda non ten de volta {1}", ownerName || tx("Alguén"), req.games?.name || ''),
      body: tx("Falade para pasalo. Sae no Inicio en «Que me prestaron»."),
      link: '/?prestamos=1',
    })
  } catch { /* sen aviso */ }
  return { error: null }
}
