import { supabase } from './supabase'
import { locale } from '../i18n'

// Plan 55 · «Cando quedamos?»: días que pode cada membro do grupo (táboa group_availability,
// sql/cousas-30). Fila = pode ese día ('yes') ou quizais ('maybe'); sen fila = sen dicir.
// Se a táboa non existe, fetchAvailability devolve { available: false } e nada se amosa.
export const AVAILABILITY_DAYS = 14
export const AVAILABILITY_EVENT = 'xogun:availability-changed'

const pad = n => String(n).padStart(2, '0')
// Data local AAAA-MM-DD (non toISOString, que é UTC)
export const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseDay = key => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d) }

export function nextDays(n = AVAILABILITY_DAYS, from = new Date()) {
  const base = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  return Array.from({ length: n }, (_, i) => dayKey(new Date(base.getFullYear(), base.getMonth(), base.getDate() + i)))
}

export const weekdayShort = key => parseDay(key).toLocaleDateString(locale, { weekday: 'short' }).replace('.', '')
export const dayNumber = key => parseDay(key).getDate()
export const dayLong = key => parseDay(key).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'short' })

export async function fetchAvailability(groupId, days = nextDays()) {
  if (!groupId) return { available: false, rows: [] }
  const { data, error } = await supabase.from('group_availability')
    .select('user_id, day, status').eq('group_id', groupId)
    .gte('day', days[0]).lte('day', days[days.length - 1])
  if (error) return { available: false, rows: [] }
  return { available: true, rows: data || [] }
}

// status: 'yes' | 'maybe' | null (quitar)
export async function setAvailability(groupId, userId, day, status) {
  const q = status
    ? supabase.from('group_availability').upsert(
        { group_id: groupId, user_id: userId, day, status, updated_at: new Date().toISOString() },
        { onConflict: 'group_id,user_id,day' })
    : supabase.from('group_availability').delete().eq('group_id', groupId).eq('user_id', userId).eq('day', day)
  const { error } = await q
  if (!error) window.dispatchEvent(new CustomEvent(AVAILABILITY_EVENT, { detail: groupId }))
  return { error }
}

// Resumo por día: quen pode e quen quizais, só membros actuais
export function summarizeDays(rows, days, memberIds) {
  const members = new Set(memberIds)
  const map = Object.fromEntries(days.map(d => [d, { day: d, yes: [], maybe: [] }]))
  for (const r of rows) {
    if (!map[r.day] || !members.has(r.user_id)) continue
    map[r.day][r.status === 'maybe' ? 'maybe' : 'yes'].push(r.user_id)
  }
  return days.map(d => map[d])
}

// Mellores días: máis «si», despois máis «quizais», despois o máis próximo. Só días con 2+ «si».
export function bestDays(summary, max = 3) {
  return summary
    .map((s, i) => ({ ...s, i }))
    .filter(s => s.yes.length >= 2)
    .sort((a, b) => b.yes.length - a.yes.length || b.maybe.length - a.maybe.length || a.i - b.i)
    .slice(0, max)
}

// Cantos membros (agás quen mira) marcaron algo nos próximos días
export const respondedIds = rows => [...new Set(rows.map(r => r.user_id))]
