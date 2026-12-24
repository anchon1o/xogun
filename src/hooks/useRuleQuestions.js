import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

// Plan 37.2: «Dúbidas de regras» (táboa rule_questions, sql/cousas-28). Preguntas curtas e a
// resposta do grupo para cada xogo. Sen a táboa, `available` queda en false e non se amosa nada.
export const QUESTION_MAX = 300
export const ANSWER_MAX = 600
const EVENT = 'xogun:rule-questions-changed'

const clean = (t, max) => String(t || '').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, max)

export function useRuleQuestions(gameId, userId) {
  const [state, setState] = useState({ loading: true, available: false, groups: [], questions: [] })

  const load = useCallback(async () => {
    if (!gameId || !userId) { setState({ loading: false, available: false, groups: [], questions: [] }); return }
    const { data: mem, error: memErr } = await supabase
      .from('group_members').select('role, groups(id, name, emoji)').eq('user_id', userId)
    const groups = (mem || []).filter(m => m.groups).map(m => ({ ...m.groups, isAdmin: m.role === 'admin' }))
    if (memErr || !groups.length) { setState({ loading: false, available: false, groups: [], questions: [] }); return }
    const { data, error } = await supabase
      .from('rule_questions').select('id, group_id, question, answer, asked_by, answered_by, created_at, answered_at')
      .eq('game_id', gameId).in('group_id', groups.map(g => g.id))
      .order('created_at', { ascending: false }).limit(100)
    if (error) { setState({ loading: false, available: false, groups: [], questions: [] }); return }
    const ids = [...new Set((data || []).flatMap(q => [q.asked_by, q.answered_by]).filter(Boolean))]
    let names = {}
    if (ids.length) {
      const { data: profs } = await supabase.from('profiles').select('id, display_name').in('id', ids)
      names = Object.fromEntries((profs || []).map(p => [p.id, p.display_name]))
    }
    const byId = Object.fromEntries(groups.map(g => [g.id, g]))
    const questions = (data || []).map(q => ({
      ...q, group: byId[q.group_id] || null,
      askedName: names[q.asked_by] || null, answeredName: names[q.answered_by] || null,
    }))
    // Primeiro as sen resposta, despois as respondidas (máis novas primeiro)
    questions.sort((a, b) => (a.answer ? 1 : 0) - (b.answer ? 1 : 0) || new Date(b.created_at) - new Date(a.created_at))
    setState({ loading: false, available: true, groups, questions })
  }, [gameId, userId])

  useEffect(() => {
    load()
    const onChange = e => { if (!e.detail || e.detail === gameId) load() }
    window.addEventListener(EVENT, onChange)
    return () => window.removeEventListener(EVENT, onChange)
  }, [load, gameId])

  const changed = () => window.dispatchEvent(new CustomEvent(EVENT, { detail: gameId }))

  const ask = useCallback(async (groupId, question) => {
    const q = clean(question, QUESTION_MAX)
    if (!q) return { error: { message: 'empty' } }
    const { error } = await supabase.from('rule_questions').insert({ group_id: groupId, game_id: gameId, question: q, asked_by: userId })
    if (!error) changed()
    return { error }
  }, [gameId, userId]) // eslint-disable-line react-hooks/exhaustive-deps

  const answer = useCallback(async (id, text) => {
    const a = clean(text, ANSWER_MAX)
    const { data, error } = await supabase.from('rule_questions')
      .update(a ? { answer: a, answered_by: userId, answered_at: new Date().toISOString() } : { answer: null, answered_by: null, answered_at: null })
      .eq('id', id).select('id')
    if (!error && data?.length) changed()
    return { error: error || (!data?.length ? { message: 'not allowed' } : null) }
  }, [userId]) // eslint-disable-line react-hooks/exhaustive-deps

  const remove = useCallback(async (id) => {
    const { data, error } = await supabase.from('rule_questions').delete().eq('id', id).select('id')
    if (!error && data?.length) changed()
    return { error: error || (!data?.length ? { message: 'not allowed' } : null) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return { ...state, ask, answer, remove, reload: load }
}
