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

// Plan 56.1 · «Propoñer este día»: abre «Que xogamos?» co grupo, o día e a xente que pode
export const isDayKey = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
export function proposeDayLink(groupId, day, userIds = []) {
  const p = new URLSearchParams({ grupo: groupId, dia: day })
  if (userIds.length) p.set('xente', userIds.join(','))
  return `/que-xogamos?${p.toString()}`
}

// Plan 56.2 · «Marca cando podes» (Inicio): grupos nos que outros xa marcaron días e eu non.
// Unha consulta para todos os meus grupos; sen a táboa devolve [].
export async function fetchPendingAvailability(groups, userId, days = nextDays()) {
  const list = (groups || []).filter(g => g.members?.length >= 2)
  if (!list.length || !userId) return []
  const { data, error } = await supabase.from('group_availability')
    .select('group_id, user_id, day, status').in('group_id', list.map(g => g.id))
    .gte('day', days[0]).lte('day', days[days.length - 1])
  if (error || !data) return []
  return list.map(g => {
    const memberIds = g.members.map(m => m.id)
    const rows = data.filter(r => r.group_id === g.id && memberIds.includes(r.user_id))
    if (rows.some(r => r.user_id === userId)) return null
    const others = respondedIds(rows)
    if (!others.length) return null
    return { group: g, responded: others, best: bestDays(summarizeDays(rows, days, memberIds), 1)[0] || null }
  }).filter(Boolean)
}

// «Agora non» por grupo neste dispositivo (3 días)
const HINT_KEY = 'xogun.availabilityHint'
export const HINT_DAYS = 3
export function hiddenAvailabilityHints() {
  try {
    const raw = JSON.parse(localStorage.getItem(HINT_KEY) || '{}')
    const now = Date.now()
    return new Set(Object.entries(raw || {}).filter(([, until]) => Number(until) > now).map(([id]) => id))
  } catch { return new Set() }
}
export function hideAvailabilityHint(groupId) {
  try {
    const raw = JSON.parse(localStorage.getItem(HINT_KEY) || '{}') || {}
    const now = Date.now()
    for (const [id, until] of Object.entries(raw)) if (!(Number(until) > now)) delete raw[id]
    raw[groupId] = now + HINT_DAYS * 864e5
    localStorage.setItem(HINT_KEY, JSON.stringify(raw))
  } catch { /* sen almacenamento */ }
}
