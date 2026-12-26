import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { notifyUser } from './useNotifications'
import { tx } from '../i18n'
import { feedbackLink } from '../lib/links'

export const FEEDBACK_KINDS = [
  { id: 'bug',  label: tx("Fallo"),    emoji: '🐛', hint: tx("Algo non funciona como debería") },
  { id: 'idea', label: tx("Proposta"), emoji: '💡', hint: tx("Unha idea para mellorar Xōgun") },
]

export const FEEDBACK_STATUSES = [
  { id: 'new',         label: tx("Novo"),        emoji: '🔵', color: 'text-blue-400' },
  { id: 'in_progress', label: tx("En progreso"), emoji: '🟠', color: 'text-xogun-accent' },
  { id: 'done',        label: tx("Feito"),       emoji: '✅', color: 'text-green-400' },
  { id: 'discarded',   label: tx("Descartado"),  emoji: '❌', color: 'text-xogun-muted' },
]

export function statusMeta(id) {
  return FEEDBACK_STATUSES.find(s => s.id === id) || FEEDBACK_STATUSES[0]
}

export function kindMeta(id) {
  return FEEDBACK_KINDS.find(k => k.id === id) || FEEDBACK_KINDS[0]
}

// ── Hook para o usuario: só o seu propio feedback ──────────────────────────────
export function useFeedback(userId) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchMine = useCallback(async () => {
    if (!userId) { setItems([]); setLoading(false); return }
    setLoading(true)
    const { data } = await supabase
      .from('feedback')
      .select('*')
      .eq('created_by', userId)
      .order('created_at', { ascending: false })
    setItems(data || [])
    setLoading(false)
  }, [userId])

  useEffect(() => { fetchMine() }, [fetchMine])

  async function createFeedback({ kind, title, description, page }) {
    if (!userId) return { error: { message: tx("Necesitas iniciar sesión") } }
    const { data, error } = await supabase
      .from('feedback')
      .insert({
        kind,
        title: title.trim(),
        description: description?.trim() || null,
        page: page || null,
        created_by: userId,
      })
      .select()
      .single()
    if (!error) await fetchMine()
    return { data, error }
  }

  async function deleteFeedback(id) {
    const { error } = await supabase.from('feedback').delete().eq('id', id)
    if (!error) setItems(prev => prev.filter(f => f.id !== id))
    return { error }
  }

  return { items, loading, createFeedback, deleteFeedback, refetch: fetchMine }
}

// ── Hook para o admin: todo o feedback ────────────────────────────────────────
export function useAdminFeedback() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchAll = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase
      .from('feedback')
      .select('*, profiles!created_by(display_name)')
      .order('created_at', { ascending: false })
    setItems(data || [])
    setLoading(false)
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  async function updateStatus(id, status, adminNote) {
    const item = items.find(f => f.id === id)
    const payload = { status }
    if (adminNote !== undefined) payload.admin_note = adminNote

    const { error } = await supabase.from('feedback').update(payload).eq('id', id)
    if (!error) {
      await fetchAll()
      // Avisar ao autor do cambio de estado
      if (item?.created_by) {
        const meta = statusMeta(status)
        notifyUser(item.created_by, {
          type: 'feedback_update',
          title: tx("O teu envío: {0}", meta.label),
          body: tx("\"{0}\" está agora en estado {1}", item.title, meta.label.toLowerCase()),
          link: feedbackLink(item.id),
        })
      }
    }
    return { error }
  }

  async function deleteFeedback(id) {
    const { error } = await supabase.from('feedback').delete().eq('id', id)
    if (!error) setItems(prev => prev.filter(f => f.id !== id))
    return { error }
  }

  return { items, loading, updateStatus, deleteFeedback, refetch: fetchAll }
}
