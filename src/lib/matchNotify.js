import { supabase } from './supabase'
import { notifyUser } from '../hooks/useNotifications'
import { tx } from '../i18n'

// Plan 54.1 · «Partidas contigo».
// Cando se garda unha partida (Marcador, «Apuntar unha partida», cola sen rede) ou se liga
// un xogador nunha partida vella (Editar partida), avísase na campá ás persoas ligadas
// (`match_players.user_id`) que non son quen garda. Sen táboas novas: faise desde o móbil
// de quen garda. As partidas gardadas seguidas (p. ex. ao subir a cola) xúntanse nun aviso
// por persoa. Non se avisa dúas veces da mesma partida á mesma persoa (lémbrase no dispositivo).

const WAIT_MS = 3000
const SEEN_KEY = 'xogun.matchNotified'
const MAX_SEEN = 500
let pending = new Map() // senderId → Map(userId → Map(matchId → gameName))
let timer = null

function loadSeen() {
  try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')) } catch { return new Set() }
}
function saveSeen(seen) {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-MAX_SEEN))) } catch { /* sen almacenamento */ }
}

export const matchLink = id => `/partidas?partida=${id}`

/** Apunta un aviso para as contas ligadas a unha partida (menos quen garda). */
export function queueMatchNotify(senderId, matchId, userIds, gameName) {
  if (!senderId || !matchId) return
  const ids = [...new Set((userIds || []).filter(id => id && id !== senderId))]
  if (!ids.length) return
  if (!pending.has(senderId)) pending.set(senderId, new Map())
  const bySender = pending.get(senderId)
  for (const uid of ids) {
    if (!bySender.has(uid)) bySender.set(uid, new Map())
    bySender.get(uid).set(matchId, gameName || '')
  }
  clearTimeout(timer)
  timer = setTimeout(flush, WAIT_MS)
}

async function flush() {
  const batch = pending
  pending = new Map()
  for (const [senderId, byUser] of batch) {
    try { await notifyPlayers(senderId, byUser) } catch { /* un aviso que falla non para nada */ }
  }
}

async function notifyPlayers(senderId, byUser) {
  const seen = loadSeen()
  const todo = []
  for (const [uid, matches] of byUser) {
    const fresh = [...matches].filter(([mid]) => !seen.has(`${mid}:${uid}`))
    if (fresh.length) todo.push([uid, fresh])
  }
  if (!todo.length) return

  const { data: me } = await supabase.from('profiles').select('display_name, email').eq('id', senderId).maybeSingle()
  const who = me?.display_name || me?.email?.replace('@xogun.app', '') || tx("Alguén")

  for (const [uid, list] of todo) {
    const names = [...new Set(list.map(([, n]) => n).filter(Boolean))]
    const one = list.length === 1
    await notifyUser(uid, {
      type: 'match_linked',
      title: one
        ? (names[0] ? tx("{0} apuntou unha partida de {1} contigo", who, names[0]) : tx("{0} apuntou unha partida contigo", who))
        : tx("{0} apuntou {1} partidas contigo", who, list.length),
      body: one
        ? tx("Xa sae nas túas partidas e estatísticas. Se non eras ti, ábrea e toca «Non era eu».")
        : names.slice(0, 3).join(', ') + (names.length > 3 ? tx(" e {0} máis", names.length - 3) : ''),
      link: one ? matchLink(list[0][0]) : '/partidas',
    })
    for (const [mid] of list) seen.add(`${mid}:${uid}`)
  }
  saveSeen(seen)
}

/** 54.2: desligarme dunha partida que gardou outra persoa. Devolve { ok, missing }. */
export async function unlinkMeFromMatch(matchId) {
  const { data, error } = await supabase.rpc('unlink_me_from_match', { p_match: matchId })
  if (error) {
    // Base sen a función (sql/cousas-29 sen executar)
    const missing = error.code === 'PGRST202' || /unlink_me_from_match/.test(error.message || '')
    return { ok: false, missing, error }
  }
  return { ok: (data || 0) > 0 }
}
