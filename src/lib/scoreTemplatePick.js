// Plantilla de marcador suxerida por xogo (Plan 25.1).
// Lémbrase no dispositivo a última escolla para cada xogo: id da plantilla
// ou 'none' (rondas simples). Se non hai escolla, suxírese a primeira
// aprobada (as aprobadas antes ca as propias pendentes; a máis nova primeiro).
const KEY = 'xogun.scoreTemplateByGame'
const MAX = 200

function readAll() {
  try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch { return {} }
}

export function rememberedTemplate(gameId) {
  if (!gameId) return undefined
  return readAll()[gameId]?.v
}

export function rememberTemplate(gameId, templateId) {
  if (!gameId) return
  try {
    const all = readAll()
    all[gameId] = { v: templateId || 'none', t: Date.now() }
    const keys = Object.keys(all)
    if (keys.length > MAX) {
      keys.sort((a, b) => (all[a].t || 0) - (all[b].t || 0))
      keys.slice(0, keys.length - MAX).forEach(k => delete all[k])
    }
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch { /* sen almacenamento */ }
}

// Só as que teñen seccións de puntos, en orde de suxestión
export function scoreTemplatesOf(presets) {
  return (presets || [])
    .filter(p => p.config?.scoreSections?.length > 0)
    .sort((a, b) => (b.approved ? 1 : 0) - (a.approved ? 1 : 0)
      || String(b.created_at || '').localeCompare(String(a.created_at || '')))
}

// Devolve { template, reason }: reason 'remembered' | 'suggested' | 'none'
export function pickTemplate(templates, gameId) {
  const list = templates || []
  const mem = rememberedTemplate(gameId)
  if (mem === 'none') return { template: null, reason: 'none' }
  const found = mem && list.find(t => t.id === mem)
  if (found) return { template: found, reason: 'remembered' }
  return list.length ? { template: list[0], reason: 'suggested' } : { template: null, reason: 'none' }
}
