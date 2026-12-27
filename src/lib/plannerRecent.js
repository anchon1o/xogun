// Plan 51.1: últimos plans de «Que xogamos?» (persoas, tempo, tipo, quen leva e etiquetas)
// gardados neste dispositivo para repetilos cun toque.
const KEY = 'xogun.planner.recent'
export const MAX_RECENT_PLANS = 4
const EVENT = 'xogun:planner-recent-changed'

function sorted(arr) { return [...(arr || [])].map(String).sort() }

/** Clave para comparar dous plans (a orde de persoas e etiquetas non conta). */
export function planKey(p) {
  if (!p) return ''
  return [Number(p.people) || 1, Number(p.mins) || 0, p.weight || 'any', sorted(p.ownerIds).join(','), sorted(p.tags).join(',')].join('|')
}

export function loadRecentPlans(userId) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || 'null')
    const list = Array.isArray(all?.[userId]) ? all[userId] : []
    return list.filter(p => p && Array.isArray(p.ownerIds) && p.ownerIds.length)
  } catch { return [] }
}

function saveAll(userId, list) {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) || 'null') || {}
    all[userId] = list
    localStorage.setItem(KEY, JSON.stringify(all))
    window.dispatchEvent(new Event(EVENT))
  } catch { /* sen almacenamento */ }
}

/**
 * Apunta un plan como o máis recente (se xa estaba, sobe arriba).
 * `names` = { id: nome } para amosar as persoas aínda que xa non sexan do círculo.
 */
export function rememberPlan(userId, plan) {
  if (!userId || !plan?.ownerIds?.length) return
  const entry = {
    people: Math.max(1, Number(plan.people) || 1),
    mins: Number(plan.mins) || 90,
    weight: plan.weight || 'any',
    ownerIds: [...plan.ownerIds],
    tags: [...(plan.tags || [])],
    names: plan.names || {},
    at: Date.now(),
  }
  const k = planKey(entry)
  const list = loadRecentPlans(userId).filter(p => planKey(p) !== k)
  saveAll(userId, [entry, ...list].slice(0, MAX_RECENT_PLANS))
}

export function forgetRecentPlans(userId) {
  if (userId) saveAll(userId, [])
}

export function onRecentPlansChanged(fn) {
  window.addEventListener(EVENT, fn)
  return () => window.removeEventListener(EVENT, fn)
}
