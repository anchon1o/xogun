import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { notifyUser } from './useNotifications'
import { tx } from '../i18n'

// Propostas de «Que xogamos?» mandadas a un grupo e votos 👍 (táboas group_proposals e
// group_proposal_votes, sql/cousas-15). Se as táboas faltan, `available` é false e nada falla.

const GAME_FIELDS = 'id, name, images, min_players, max_players, min_duration, max_duration'

// Manda unha proposta ao grupo e avisa aos outros membros
export async function sendProposal({ group, userId, authorName, title, playOn, items }) {
  const { data, error } = await supabase.from('group_proposals').insert({
    group_id: group.id,
    created_by: userId,
    title: title.trim().slice(0, 120),
    play_on: playOn || null,
    items: items.map(it => ({ game_id: it.game_id, owners: it.owners || [] })),
  }).select('id').single()
  if (error) return { error }
  const link = `/grupos/${group.id}?proposta=${data.id}`
  await Promise.all(group.members.filter(m => m.id !== userId).map(m =>
    notifyUser(m.id, {
      type: 'group_proposal',
      title: tx("{0} propón xogos en «{1}»", authorName, group.name),
      body: tx("{0} · vota os que che apetecen", title),
      link,
    }).catch(() => {}),
  ))
  return { data }
}

export function useGroupProposals(groupId, userId) {
  const [proposals, setProposals] = useState([])
  const [available, setAvailable] = useState(true)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    if (!groupId) return
    const { data, error } = await supabase.from('group_proposals')
      .select('id, group_id, created_by, title, play_on, items, created_at')
      .eq('group_id', groupId).order('created_at', { ascending: false }).limit(20)
    if (error) { setAvailable(false); setProposals([]); setLoading(false); return }
    setAvailable(true)
    const rows = data || []
    const ids = rows.map(p => p.id)
    const gameIds = [...new Set(rows.flatMap(p => (p.items || []).map(it => it.game_id)))]
    const [v, g] = await Promise.all([
      ids.length ? supabase.from('group_proposal_votes').select('proposal_id, game_id, user_id').in('proposal_id', ids) : Promise.resolve({ data: [] }),
      gameIds.length ? supabase.from('games').select(GAME_FIELDS).in('id', gameIds) : Promise.resolve({ data: [] }),
    ])
    const gamesById = Object.fromEntries((g.data || []).map(x => [x.id, x]))
    const votes = v.data || []
    setProposals(rows.map(p => ({
      ...p,
      items: (p.items || []).filter(it => gamesById[it.game_id]).map((it, i) => ({
        ...it,
        order: i,
        game: gamesById[it.game_id],
        voters: votes.filter(x => x.proposal_id === p.id && x.game_id === it.game_id).map(x => x.user_id),
      })),
    })))
    setLoading(false)
  }, [groupId])

  useEffect(() => { setLoading(true); load() }, [load])

  // Poñer ou quitar o meu 👍 nun xogo (cambio ao momento; se falla, vólvese atrás)
  const toggleVote = useCallback(async (proposalId, gameId) => {
    if (!userId) return { error: true }
    const prop = proposals.find(p => p.id === proposalId)
    const had = prop?.items.find(it => it.game_id === gameId)?.voters.includes(userId)
    const flip = add => setProposals(prev => prev.map(p => p.id !== proposalId ? p : {
      ...p,
      items: p.items.map(it => it.game_id !== gameId ? it : {
        ...it, voters: add ? [...it.voters, userId] : it.voters.filter(id => id !== userId),
      }),
    }))
    flip(!had)
    const { error } = had
      ? await supabase.from('group_proposal_votes').delete().eq('proposal_id', proposalId).eq('game_id', gameId).eq('user_id', userId)
      : await supabase.from('group_proposal_votes').insert({ proposal_id: proposalId, game_id: gameId, user_id: userId })
    if (error) flip(!!had)
    return { error }
  }, [proposals, userId])

  const removeProposal = useCallback(async proposalId => {
    const { error } = await supabase.from('group_proposals').delete().eq('id', proposalId)
    if (!error) setProposals(prev => prev.filter(p => p.id !== proposalId))
    return { error }
  }, [])

  return { proposals, available, loading, toggleVote, removeProposal, refetch: load }
}
