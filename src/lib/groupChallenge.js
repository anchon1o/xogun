// Plan 50 · Reto do mes do grupo, sen táboas.
// Cada mes o grupo ten un reto escollido cunha semente (id do grupo + AAAA-MM), sempre
// distinto do do mes anterior, e calcúlase coas partidas rematadas visibles con 2+ membros
// (groupMatchesOf, mesma regra ca a Clasificación e «O ano do grupo»). Todos os membros
// ven o mesmo reto; o progreso pode variar un pouco porque cada un ve só as partidas
// que creou ou nas que xogou.
import { supabase } from './supabase'
import { groupMatchesOf } from './yearInGames'
import { tx, locale } from '../i18n'

const nameOf = p => (p.profiles?.display_name || p.guest_name || '').trim()
const gameKey = m => m.game_id || `n:${(m.game_name || m.games?.name || '').trim().toLowerCase()}`
const gameName = m => m.games?.name || m.game_name || tx("Sen xogo")

// Tipos de reto. `min` = mínimo de membros para que teña sentido.
const TYPES = [
  { id: 'plays', target: () => 4, icon: '🎲' },
  { id: 'distinct', target: () => 3, icon: '🧩' },
  { id: 'debuts', target: () => 2, icon: '✨' },
  { id: 'people', target: n => Math.min(n, 5), icon: '🙋', min: 3 },
]

function hash(s) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0
}

const monthKey = (y, m) => `${y}-${String(m + 1).padStart(2, '0')}`

// Tipo do reto dun mes: semente do mes, saltando o tipo do mes anterior
function typeFor(groupId, y, m, members) {
  const types = TYPES.filter(t => !t.min || members >= t.min)
  const pick = (yy, mm) => types[hash(`${groupId}:${monthKey(yy, mm)}`) % types.length]
  const prev = m === 0 ? [y - 1, 11] : [y, m - 1]
  const t = pick(y, m)
  if (types.length > 1 && t.id === pick(...prev).id) return types[(types.indexOf(t) + 1) % types.length]
  return t
}

/**
 * Reto dun mes (por defecto o actual) para un grupo.
 * `matches`: partidas rematadas visibles (con match_players e profiles); `members`: membros do grupo.
 * Devolve { type, icon, target, value, done, items, title, left, month, daysLeft, year, monthIndex }.
 */
export function groupChallenge(matches, members, groupId, now = new Date(), offset = 0) {
  const base = new Date(now.getFullYear(), now.getMonth() + offset, 1)
  const y = base.getFullYear(), mo = base.getMonth()
  const type = typeFor(groupId, y, mo, members.length)
  const target = Math.max(1, type.target(members.length))
  const list = groupMatchesOf(matches, members)
  const inMonth = list.filter(x => x.d.getFullYear() === y && x.d.getMonth() === mo)

  let value = 0, items = []
  if (type.id === 'plays') {
    value = inMonth.length
    const counts = new Map()
    for (const { m } of inMonth) counts.set(gameName(m), (counts.get(gameName(m)) || 0) + 1)
    items = [...counts].sort((a, b) => b[1] - a[1]).map(([n, c]) => (c > 1 ? `${n} ×${c}` : n))
  } else if (type.id === 'distinct') {
    const games = new Map()
    for (const { m } of inMonth) games.set(gameKey(m), gameName(m))
    value = games.size
    items = [...games.values()]
  } else if (type.id === 'debuts') {
    const first = new Map()
    for (const { m, d } of list) {
      const k = gameKey(m)
      if (!first.has(k) || d < first.get(k).d) first.set(k, { d, name: gameName(m) })
    }
    items = [...first.values()].filter(f => f.d.getFullYear() === y && f.d.getMonth() === mo).map(f => f.name)
    value = items.length
  } else if (type.id === 'people') {
    const ids = new Set(members.map(m => m.id))
    const names = new Map(members.map(m => [(m.display_name || '').trim().toLowerCase(), m.display_name]))
    const seen = new Map()
    for (const { inGroup } of inMonth) {
      for (const p of inGroup) {
        const key = p.user_id && ids.has(p.user_id)
          ? (members.find(x => x.id === p.user_id)?.display_name || '').trim().toLowerCase()
          : nameOf(p).toLowerCase()
        if (key && !seen.has(key)) seen.set(key, names.get(key) || nameOf(p))
      }
    }
    value = seen.size
    items = [...seen.values()]
  }

  const daysInMonth = new Date(y, mo + 1, 0).getDate()
  const daysLeft = offset === 0 ? Math.max(0, daysInMonth - now.getDate()) : 0
  const month = base.toLocaleDateString(locale, { month: 'long' })
  return {
    type: type.id, icon: type.icon, target, value,
    done: value >= target, items, daysLeft, month, year: y, monthIndex: mo,
    title: challengeTitle(type.id, target),
    left: challengeLeft(type.id, Math.max(0, target - value)),
  }
}

export function challengeTitle(type, n) {
  switch (type) {
    case 'plays': return tx("Xogar {0} partidas xuntos", n)
    case 'distinct': return tx("Xogar {0} xogos distintos", n)
    case 'debuts': return n === 1 ? tx("Estrear 1 xogo") : tx("Estrear {0} xogos", n)
    case 'people': return tx("Que xoguen {0} persoas do grupo", n)
    default: return ''
  }
}

export function challengeLeft(type, n) {
  if (n <= 0) return tx("Reto conseguido!")
  switch (type) {
    case 'plays': return n === 1 ? tx("Falta 1 partida") : tx("Faltan {0} partidas", n)
    case 'distinct': return n === 1 ? tx("Falta 1 xogo distinto") : tx("Faltan {0} xogos distintos", n)
    case 'debuts': return n === 1 ? tx("Falta estrear 1 xogo") : tx("Falta estrear {0} xogos", n)
    case 'people': return n === 1 ? tx("Falta 1 persoa por xogar") : tx("Faltan {0} persoas por xogar", n)
    default: return ''
  }
}

export function daysLeftText(n) {
  if (n <= 0) return tx("último día do mes")
  return n === 1 ? tx("queda 1 día") : tx("quedan {0} días", n)
}

// Pista de que facer, segundo o tipo
export function challengeHint(type) {
  switch (type) {
    case 'plays': return tx("Conta cada partida rematada que gardedes con 2 ou máis persoas do grupo.")
    case 'distinct': return tx("Conta cada xogo diferente que xoguedes xuntos este mes.")
    case 'debuts': return tx("Un xogo que o grupo nunca xogara xunto. Mira «Aínda sen estrear entre nós».")
    case 'people': return tx("Cada persoa do grupo que xogue polo menos unha partida co grupo este mes.")
    default: return ''
  }
}

// Partidas rematadas visibles, compartidas entre «Reto do mes», «O ano do grupo» e o Inicio
// (cache en memoria 2 min para non pedilas dúas veces na mesma páxina).
const CACHE_MS = 2 * 60 * 1000
let cache = null
export function forgetVisibleFinished() { cache = null }
export function fetchVisibleFinished() {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.promise
  const promise = supabase.from('matches')
    .select('id, status, game_id, game_name, duration_mins, finished_at, started_at, created_at, games(name), match_players(user_id, guest_name, winner, profiles(display_name))')
    .eq('status', 'finished')
    .order('created_at', { ascending: false }).limit(1000)
    .then(({ data, error }) => {
      if (error) { cache = null; return [] }
      return data || []
    })
  cache = { at: Date.now(), promise }
  return promise
}
