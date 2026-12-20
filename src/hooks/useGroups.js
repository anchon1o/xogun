import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { GAME_LIST_COLUMNS } from './useGames'

const PROFILE_FIELDS = 'id, display_name, email, avatar_id, avatar_color'

// Os meus grupos, cos seus membros
export function useGroups(userId) {
  const [groups, setGroups]   = useState([])
  const [loading, setLoading] = useState(true)

  const fetch = useCallback(async () => {
    if (!userId) { setLoading(false); return }
    setLoading(true)
    const { data } = await supabase
      .from('groups')
      .select(`id, name, emoji, code, created_by, created_at, group_members(user_id, role, joined_at, profiles(${PROFILE_FIELDS}))`)
      .order('created_at', { ascending: true })
    setGroups((data || []).map(g => ({
      ...g,
      members: (g.group_members || []).filter(m => m.profiles).map(m => ({ ...m.profiles, role: m.role, joined_at: m.joined_at })),
      isAdmin: (g.group_members || []).some(m => m.user_id === userId && m.role === 'admin'),
    })))
    setLoading(false)
  }, [userId])

  useEffect(() => { fetch() }, [fetch])

  async function createGroup(name, emoji = '🎲') {
    const { data, error } = await supabase.rpc('create_group', { p_name: name, p_emoji: emoji })
    if (!error) await fetch()
    return { data, error }
  }

  async function joinGroup(code) {
    const { data, error } = await supabase.rpc('join_group', { p_code: code })
    if (!error) await fetch()
    return { data, error }
  }

  async function leaveGroup(groupId) {
    const { error } = await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId)
    if (!error) await fetch()
    return { error }
  }

  async function removeMember(groupId, memberId) {
    const { error } = await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', memberId)
    if (!error) await fetch()
    return { error }
  }

  async function setRole(groupId, memberId, role) {
    const { error } = await supabase.from('group_members').update({ role }).eq('group_id', groupId).eq('user_id', memberId)
    if (!error) await fetch()
    return { error }
  }

  async function renameGroup(groupId, name, emoji) {
    const { error } = await supabase.from('groups').update({ name, emoji }).eq('id', groupId)
    if (!error) await fetch()
    return { error }
  }

  async function regenerateCode(groupId) {
    const { data, error } = await supabase.rpc('regenerate_group_code', { p_group: groupId })
    if (!error) await fetch()
    return { data, error }
  }

  async function deleteGroup(groupId) {
    const { error } = await supabase.from('groups').delete().eq('id', groupId)
    if (!error) await fetch()
    return { error }
  }

  return { groups, loading, refetch: fetch, createGroup, joinGroup, leaveGroup, removeMember, setRole, renameGroup, regenerateCode, deleteGroup }
}

// Ludoteca combinada: xogos que teñen (e me deixan ver) as persoas indicadas
export function useSharedLibrary(userIds) {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const key = [...(userIds || [])].sort().join(',')

  useEffect(() => {
    let cancel = false
    if (!key) { setEntries([]); setLoading(false); return }
    setLoading(true)
    supabase
      .from('user_games')
      .select(`user_id, status, loaned_to, games(${GAME_LIST_COLUMNS})`)
      .in('user_id', key.split(','))
      .in('status', ['owned', 'wishlist'])
      .then(({ data }) => { if (!cancel) { setEntries((data || []).filter(e => e.games)); setLoading(false) } })
    return () => { cancel = true }
  }, [key])

  return { entries, loading }
}

export function displayName(p) {
  return p?.display_name || p?.email?.replace('@xogun.app', '') || 'Usuario'
}
