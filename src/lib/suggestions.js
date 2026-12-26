// Plan 44: suxestións de edición das fichas (`game_edit_suggestions`).
// A RLS deixa ver a cada persoa só as súas; os admins ven todas e poden aprobalas.
import { supabase } from './supabase'
import { notifyUser } from '../hooks/useNotifications'
import { logActivity } from '../hooks/useActivityLog'
import { tx } from '../i18n'
import { GAME_LIST_COLUMNS } from '../hooks/useGames'

export const SUGGESTIONS_EVENT = 'xogun:suggestions-changed'

export function announceSuggestions() {
  try { window.dispatchEvent(new Event(SUGGESTIONS_EVENT)) } catch { /* nada */ }
}

// Nome amigable de cada campo de `games`
export function fieldLabel(field) {
  const labels = {
    name: tx("Nome"), description: tx("Descrición"), publisher: tx("Editorial"), designer: tx("Deseño"),
    year_published: tx("Ano"), min_players: tx("Xogadores mín."), max_players: tx("Xogadores máx."),
    min_duration: tx("Duración mín."), max_duration: tx("Duración máx."), age: tx("Idade"),
    complexity: tx("Complexidade"), bgg_id: 'BGG', images: tx("Imaxes"), videos: tx("Vídeos"),
    rules_url: tx("Manual"), sleeves: tx("Fundas"), category_ids: tx("Categorías"), mechanic_ids: tx("Mecánicas"),
    guide_theme: tx("De que vai"), guide_goal: tx("Obxectivo"), guide_setup: tx("Preparación"),
    guide_turn: tx("Como se xoga"), guide_end: tx("Fin e quen gaña"), guide_tips: tx("Ollo con…"),
    guide_layout: tx("Disposición na mesa"), guide_images: tx("Fotos da explicación"),
  }
  if (labels[field]) return labels[field]
  const es = field.match(/^(guide_\w+)_es$/)
  if (es && labels[es[1]]) return `${labels[es[1]]} (ES)`
  return field
}

// Texto curto para amosar un valor (antigo ou novo)
export function valueText(value, { categories = [], mechanics = [], field } = {}) {
  if (value === null || value === undefined || value === '' || (Array.isArray(value) && !value.length)) return tx("(baleiro)")
  if (field === 'category_ids' || field === 'mechanic_ids') {
    const list = field === 'category_ids' ? categories : mechanics
    return value.map(id => list.find(x => x.id === id)?.name || `#${id}`).join(', ')
  }
  if (field === 'images') return value.length === 1 ? tx("1 imaxe") : tx("{0} imaxes", value.length)
  if (field === 'videos' && Array.isArray(value)) return value.map(v => v?.title || v?.url || '?').join(', ')
  if (field === 'sleeves' && Array.isArray(value)) return value.map(s => `${s.count ?? '?'} × ${s.w ?? '?'}×${s.h ?? '?'}`).join(', ')
  if (field === 'guide_images' && typeof value === 'object') {
    const n = Object.keys(value).length
    return n === 1 ? tx("1 foto") : tx("{0} fotos", n)
  }
  if (Array.isArray(value)) return value.map(v => (typeof v === 'object' ? JSON.stringify(v) : String(v))).join(', ')
  if (typeof value === 'object') return JSON.stringify(value)
  return String(value)
}

// Suxestións pendentes dun xogo (as que a RLS deixe ver), as máis vellas primeiro
export async function fetchGameSuggestions(gameId) {
  const { data, error } = await supabase
    .from('game_edit_suggestions')
    .select('*, profiles!suggested_by(display_name)')
    .eq('game_id', gameId)
    .eq('status', 'pending')
    .order('created_at')
  return { data: data || [], error }
}

// Plan 45.1: as miñas suxestións (calquera estado), as máis novas primeiro, co xogo para abrir a ficha
export async function fetchMySuggestions(userId, limit = 100) {
  const { data, error } = await supabase
    .from('game_edit_suggestions')
    .select(`id, game_id, field, new_value, note, status, review_note, created_at, reviewed_at, games(${GAME_LIST_COLUMNS})`)
    .eq('suggested_by', userId)
    .order('created_at', { ascending: false })
    .limit(limit)
  return { data: data || [], error }
}

// Aprobar ('approved') ou rexeitar ('rejected'). Ao aprobar, primeiro cámbiase o xogo:
// se falla, a suxestión queda pendente. `notify: false` non avisa a quen a fixo (para avisar unha
// soa vez ao aprobar varias con `notifySuggestionAuthor`). Devolve { error }.
// `reviewNote` (opcional, ao rexeitar): por que; vese en Perfil → «Os meus cambios ás fichas».
export async function resolveSuggestion(suggestion, status, reviewerId, { gameName, notify = true, reviewNote } = {}) {
  const { id, game_id: gameId, field, new_value: newValue, suggested_by: author } = suggestion
  const name = gameName || suggestion.games?.name || tx("xogo")
  if (status === 'approved') {
    const { data, error } = await supabase.from('games').update({ [field]: newValue }).eq('id', gameId).select('id')
    if (error) return { error }
    if (!data?.length) return { error: new Error('no row') }
  }
  const { data, error } = await supabase.from('game_edit_suggestions')
    .update({
      status, reviewed_by: reviewerId, reviewed_at: new Date().toISOString(),
      ...(reviewNote?.trim() ? { review_note: reviewNote.trim().slice(0, 300) } : {}),
    })
    .eq('id', id).select('id')
  if (error) return { error }
  if (!data?.length) return { error: new Error('no row') }
  logActivity(reviewerId, {
    action: status === 'approved' ? 'suggestion_approved' : 'suggestion_rejected',
    targetType: 'suggestion',
    targetName: `${name} · ${field}`,
  })
  if (notify) notifySuggestionAuthor(author, status, name, reviewerId, gameId, reviewNote)
  announceSuggestions()
  return { error: null }
}

// Plan 45.2: o aviso abre a ficha do xogo (/catalogo?xogo=<id>)
export function gameLink(gameId) {
  return gameId ? `/catalogo?xogo=${gameId}` : '/catalogo'
}

export function notifySuggestionAuthor(author, status, name, reviewerId, gameId, reviewNote) {
  if (!author || author === reviewerId) return
  const why = reviewNote?.trim() ? ` · ${reviewNote.trim().slice(0, 120)}` : ''
  notifyUser(author, {
    type: 'suggestion_approved',
    title: status === 'approved' ? tx("Suxestión aprobada") : tx("Suxestión rexeitada"),
    body: status === 'approved' ? tx("A túa suxestión para \"{0}\" foi aprobada", name) : tx("A túa suxestión para \"{0}\" foi rexeitada", name) + why,
    link: gameLink(gameId),
  })
}

// Plan 44.2: aprobar un xogo novo pendente (o mesmo que Admin → Xogos). Devolve { error }.
export async function approveGame(game, reviewerId) {
  const { data, error } = await supabase.from('games')
    .update({ approved: true, approved_by: reviewerId, approved_at: new Date().toISOString() })
    .eq('id', game.id).select('id')
  if (error) return { error }
  if (!data?.length) return { error: new Error('no row') }
  logActivity(reviewerId, { action: 'game_approved', targetType: 'game', targetName: game.name })
  if (game.added_by && game.added_by !== reviewerId) {
    notifyUser(game.added_by, {
      type: 'game_approved',
      title: tx("Xogo aprobado"),
      body: tx("\"{0}\" xa está dispoñible no catálogo", game.name),
      link: gameLink(game.id),
    })
  }
  announceSuggestions()
  return { error: null }
}
