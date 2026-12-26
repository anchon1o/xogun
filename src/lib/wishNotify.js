import { supabase } from './supabase'
import { notifyUser } from '../hooks/useNotifications'
import { tx } from '../i18n'
import { gameLink, collectionLink } from './links'

// Plan 19.2: cando un xogo entra como «Teño» na colección de alguén, avísase ás persoas que o
// teñen en «Quero xogar» (play_wishes) e poden ver esa colección (amizades e compañeiros de grupo,
// que son tamén os únicos que a RLS de play_wishes deixa ver). Sen táboas novas: faise desde o
// móbil de quen engade o xogo. Os xogos engadidos seguidos (importar varios) xúntanse nun só aviso
// por persoa. Non se avisa dúas veces do mesmo xogo á mesma persoa (lémbrase no dispositivo).

const WAIT_MS = 3000
const SEEN_KEY = 'xogun.wishNotified'
const MAX_SEEN = 500
let pending = new Map() // userId → Set(gameId)
let timer = null

function loadSeen() {
  try { return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]')) } catch { return new Set() }
}
function saveSeen(seen) {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify([...seen].slice(-MAX_SEEN))) } catch { /* sen almacenamento */ }
}

export function queueWishNotify(ownerId, gameId, visibility) {
  if (!ownerId || !gameId || visibility === 'private') return
  if (!pending.has(ownerId)) pending.set(ownerId, new Set())
  pending.get(ownerId).add(gameId)
  clearTimeout(timer)
  timer = setTimeout(flush, WAIT_MS)
}

async function flush() {
  const batch = pending
  pending = new Map()
  for (const [ownerId, ids] of batch) {
    try { await notifyWishers(ownerId, [...ids]) } catch { /* un aviso que falla non para nada */ }
  }
}

async function notifyWishers(ownerId, gameIds) {
  const { data: wishes, error } = await supabase
    .from('play_wishes').select('user_id, game_id')
    .in('game_id', gameIds).neq('user_id', ownerId)
  if (error || !wishes?.length) return

  const seen = loadSeen()
  const byUser = {}
  for (const w of wishes) {
    const key = `${ownerId}:${w.user_id}:${w.game_id}`
    if (seen.has(key)) continue
    seen.add(key)
    ;(byUser[w.user_id] ||= []).push(w.game_id)
  }
  const users = Object.keys(byUser)
  if (!users.length) return

  const [{ data: me }, { data: games }] = await Promise.all([
    supabase.from('profiles').select('display_name').eq('id', ownerId).single(),
    supabase.from('games').select('id, name').in('id', [...new Set(Object.values(byUser).flat())]),
  ])
  const nameOf = Object.fromEntries((games || []).map(g => [g.id, g.name]))
  const who = me?.display_name || tx("Alguén")

  for (const uid of users) {
    const ids = byUser[uid].filter(id => nameOf[id])
    const names = ids.map(id => nameOf[id])
    if (!names.length) continue
    const shown = names.slice(0, 3).join(', ') + (names.length > 3 ? tx(" e {0} máis", names.length - 3) : '')
    await notifyUser(uid, {
      type: 'wish_available',
      title: names.length === 1
        ? tx("{0} xa ten {1}", who, names[0])
        : tx("{0} xa ten {1} xogos que queres xogar", who, names.length),
      body: names.length === 1 ? tx("Está na túa lista «Quero xogar». Pídello para a próxima quedada.") : shown,
      // Un só xogo → a súa ficha (quen o ten, «Pedirllo prestado»); varios → a colección de quen os ten
      link: names.length === 1 ? gameLink(ids[0]) : collectionLink(ownerId),
    })
  }
  saveSeen(seen)
}
