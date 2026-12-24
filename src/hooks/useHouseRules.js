import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

// Plan 36: «Regras da casa» (táboa house_rules, sql/cousas-27). Unha nota por grupo e xogo,
// que ven e cambian os membros do grupo. Se a táboa non existe, `available` queda en false
// e ningún bloque se amosa.
export const HOUSE_RULES_MAX = 1000
const EVENT = 'xogun:house-rules-changed'

export const cleanRules = text => String(text || '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, HOUSE_RULES_MAX)

// Os meus grupos e as súas regras para este xogo
export function useHouseRules(gameId, userId) {
  const [state, setState] = useState({ loading: true, available: false, groups: [] })

  const load = useCallback(async () => {
    if (!gameId || !userId) { setState({ loading: false, available: false, groups: [] }); return }
    const { data: mem, error: memErr } = await supabase
      .from('group_members').select('group_id, groups(id, name, emoji)').eq('user_id', userId)
    const groups = (mem || []).map(m => m.groups).filter(Boolean)
    if (memErr || !groups.length) { setState({ loading: false, available: false, groups: [] }); return }
    const { data, error } = await supabase
      .from('house_rules').select('group_id, text, updated_at, updated_by')
      .eq('game_id', gameId).in('group_id', groups.map(g => g.id))
    if (error) { setState({ loading: false, available: false, groups: [] }); return }
    // Nomes de quen cambiou cada unha (consulta aparte: non depende de nomes de FK)
    const authorIds = [...new Set((data || []).map(r => r.updated_by).filter(Boolean))]
    let names = {}
    if (authorIds.length) {
      const { data: profs } = await supabase.from('profiles').select('id, display_name').in('id', authorIds)
      names = Object.fromEntries((profs || []).map(p => [p.id, p.display_name]))
    }
    const byGroup = Object.fromEntries((data || []).map(r => [r.group_id, { ...r, author: names[r.updated_by] || null }]))
    setState({
      loading: false, available: true,
      groups: groups
        .map(g => ({ ...g, rule: byGroup[g.id]?.text?.trim() ? byGroup[g.id] : null }))
        .sort((a, b) => (b.rule ? 1 : 0) - (a.rule ? 1 : 0) || a.name.localeCompare(b.name)),
    })
  }, [gameId, userId])

  useEffect(() => {
    load()
    const onChange = e => { if (!e.detail || e.detail === gameId) load() }
    window.addEventListener(EVENT, onChange)
    return () => window.removeEventListener(EVENT, onChange)
  }, [load, gameId])

  const save = useCallback(async (groupId, text) => {
    const { error } = await supabase.from('house_rules').upsert({
      group_id: groupId, game_id: gameId, text: cleanRules(text),
      updated_by: userId, updated_at: new Date().toISOString(),
    }, { onConflict: 'group_id,game_id' })
    if (!error) window.dispatchEvent(new CustomEvent(EVENT, { detail: gameId }))
    return { error }
  }, [gameId, userId])

  return { ...state, withRules: state.groups.filter(g => g.rule), save, reload: load }
}
