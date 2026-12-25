import { supabase } from './supabase'

/**
 * Plan 40.1 · Explicacións que faltan. Un xogo «non ten como aprendelo» se non ten explicación
 * «Como se xoga» (aproximación: `guide_goal` baleiro, igual ca 39.2, para non descargar os textos)
 * nin ningún vídeo (`videos`, que xa vén nas listas).
 */
export function hasVideo(game) {
  return Array.isArray(game?.videos) && game.videos.some(v => v && (v.url || typeof v === 'string'))
}

// Ids (dos pedidos) que teñen `guide_goal`. null se falla a consulta.
export async function fetchGuideIds(ids) {
  const list = [...new Set(ids)].filter(Boolean)
  if (!list.length) return new Set()
  const chunks = []
  for (let i = 0; i < list.length; i += 120) chunks.push(list.slice(i, i + 120))
  const results = await Promise.all(chunks.map(c => supabase.from('games').select('id').in('id', c).not('guide_goal', 'is', null)))
  if (results.some(r => r.error)) return null
  return new Set(results.flatMap(r => (r.data || []).map(x => x.id)))
}

// Abre o formulario da ficha na sección «Como se xoga» (GamesPage le ?editar=<id>)
export function editGuidePath(gameId) {
  return `/catalogo?editar=${encodeURIComponent(gameId)}`
}
