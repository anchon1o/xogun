// Plan 49.1 · «O teu ano en xogos» (Estatísticas): resumo dun ano coas partidas
// rematadas nas que xogaches (as mesmas que se ven en Partidas) e a túa colección.
// «Eu» = fila co meu user_id ou co meu nome amosado (o Marcador garda nomes), igual ca Rivais.
// Data de cada partida = matchDate (finished_at → started_at → created_at), en hora local.
import { matchDate } from './matchPeriod'
import { computeRivals } from './rivals'
import { tx } from '../i18n'

const nameOf = p => (p.profiles?.display_name || p.guest_name || '').trim()
const gameKey = m => m.game_id || `n:${(m.game_name || m.games?.name || '').trim().toLowerCase()}`
const gameName = m => m.games?.name || m.game_name || tx("Sen xogo")

function myFinished(matches, userId, userName) {
  const me = (userName || '').trim().toLowerCase()
  const isMe = p => (userId && p.user_id === userId) || (me && nameOf(p).toLowerCase() === me)
  const out = []
  for (const m of matches || []) {
    if (m.status !== 'finished') continue
    const mine = (m.match_players || []).find(isMe)
    const d = matchDate(m)
    if (!mine || !d) continue
    out.push({ m, mine, d })
  }
  return out
}

// Anos con partidas nas que xoguei (o máis recente primeiro) e o ano que se amosa por defecto:
// o actual se ten partidas; se non, o último con partidas
export function yearsWithPlays(matches, userId, userName, now = new Date()) {
  const counts = new Map()
  for (const { d } of myFinished(matches, userId, userName)) {
    const y = d.getFullYear()
    counts.set(y, (counts.get(y) || 0) + 1)
  }
  const years = [...counts.keys()].sort((a, b) => b - a)
  const current = now.getFullYear()
  return { years, counts, defaultYear: counts.has(current) ? current : (years[0] || current) }
}

export function yearSummary(matches, collection, { userId, userName, year }) {
  const all = myFinished(matches, userId, userName)
  // Primeira partida de cada xogo (en todos os anos) para saber cales se estrearon este ano
  const first = new Map()
  for (const { m, d } of all) {
    const k = gameKey(m)
    if (!first.has(k) || d < first.get(k)) first.set(k, d)
  }
  const inYear = all.filter(x => x.d.getFullYear() === year)

  const games = new Map()
  const months = Array(12).fill(0)
  let totalMins = 0, wins = 0, withWinner = 0
  for (const { m, mine, d } of inYear) {
    const k = gameKey(m)
    const g = games.get(k) || { key: k, gameId: m.game_id || null, name: gameName(m), count: 0, wins: 0 }
    g.count++
    if (mine.winner) { g.wins++; wins++ }
    if ((m.match_players || []).some(p => p.winner)) withWinner++
    games.set(k, g)
    months[d.getMonth()]++
    const mins = Number(m.duration_mins)
    if (mins > 0) totalMins += mins
  }
  const gameList = [...games.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  const debuts = gameList.filter(g => first.get(g.key)?.getFullYear() === year)

  // Mes máis activo: só se destaca (2+ partidas e sen empate co segundo)
  const maxMonth = Math.max(...months)
  const busiest = maxMonth >= 2 && months.filter(n => n === maxMonth).length === 1
    ? { month: months.indexOf(maxMonth), count: maxMonth } : null

  // Con quen máis xogaches este ano (Rivais só coas partidas do ano)
  const { list: rivals } = computeRivals(inYear.map(x => x.m), userId, userName)
  const partner = rivals[0] || null

  // A mellor nota entre os xogos que xogaches este ano (a túa nota da colección)
  const byGameId = new Map((collection || []).filter(e => e.game_id).map(e => [e.game_id, e]))
  let best = null
  for (const g of gameList) {
    const e = g.gameId && byGameId.get(g.gameId)
    const r = Number(e?.personal_rating)
    if (!(r > 0)) continue
    if (!best || r > best.rating || (r === best.rating && g.count > best.count)) {
      best = { ...g, rating: r, game: e.games || null }
    }
  }

  // Xogos que entraron na colección como «Teño»/favorito ese ano
  const added = (collection || []).filter(e => ['owned', 'favorite'].includes(e.status) && e.created_at
    && new Date(e.created_at).getFullYear() === year)

  const top = gameList[0] || null
  return {
    year,
    plays: inYear.length,
    totalMins,
    distinct: gameList.length,
    debuts,
    wins,
    withWinner,
    winRate: inYear.length ? Math.round((wins / inYear.length) * 100) : 0,
    top: top && top.count >= 2 ? { ...top, game: (top.gameId && byGameId.get(top.gameId)?.games) || null } : null,
    games: gameList,
    busiest,
    partner,
    best,
    added: added.length,
  }
}

export function fmtHours(mins) {
  if (!mins) return '0'
  if (mins < 60) return `${mins} min`
  const h = mins / 60
  return h < 10 ? `${Math.round(h * 10) / 10} h`.replace('.', ',') : `${Math.round(h)} h`
}

// Plan 49.2 · «O ano do grupo»: partidas rematadas visibles con 2+ membros do grupo
// (mesma regra ca a Clasificación e «Aínda sen estrear entre nós»: conta no grupo ou
// nome igual ao nome amosado dun membro). Persoas agrupadas polo nome en minúsculas.
export function groupMatchesOf(matches, members) {
  const ids = new Set(members.map(m => m.id))
  const names = new Set(members.map(m => (m.display_name || '').trim().toLowerCase()).filter(Boolean))
  const isMember = p => (p.user_id && ids.has(p.user_id)) || names.has(nameOf(p).toLowerCase())
  const out = []
  for (const m of matches || []) {
    if (m.status && m.status !== 'finished') continue
    const inGroup = (m.match_players || []).filter(isMember)
    const d = matchDate({ ...m, status: 'finished' })
    if (inGroup.length >= 2 && d) out.push({ m, inGroup, d })
  }
  return out
}

export function groupYears(list, now = new Date()) {
  const set = new Set(list.map(x => x.d.getFullYear()))
  const years = [...set].sort((a, b) => b - a)
  const current = now.getFullYear()
  return { years, defaultYear: set.has(current) ? current : (years[0] || current) }
}

export function groupYearSummary(list, year) {
  const first = new Map()
  for (const { m, d } of list) {
    const k = gameKey(m)
    if (!first.has(k) || d < first.get(k)) first.set(k, d)
  }
  const inYear = list.filter(x => x.d.getFullYear() === year)
  const games = new Map(), wins = new Map(), present = new Map()
  let totalMins = 0
  for (const { m, inGroup } of inYear) {
    const k = gameKey(m)
    const g = games.get(k) || { key: k, gameId: m.game_id || null, name: gameName(m), count: 0 }
    g.count++
    games.set(k, g)
    const mins = Number(m.duration_mins)
    if (mins > 0) totalMins += mins
    const seen = new Set()
    for (const p of inGroup) {
      const name = nameOf(p)
      const key = name.toLowerCase()
      if (!key || seen.has(key)) continue
      seen.add(key)
      const pr = present.get(key) || { name, count: 0 }
      pr.count++
      present.set(key, pr)
      if (p.winner) {
        const w = wins.get(key) || { name, count: 0 }
        w.count++
        wins.set(key, w)
      }
    }
  }
  const byCount = (a, b) => b.count - a.count || a.name.localeCompare(b.name)
  const gameList = [...games.values()].sort(byCount)
  const winList = [...wins.values()].sort(byCount)
  const presentList = [...present.values()].sort(byCount)
  // Campión e xogo do ano só se destacan (2+ e sen empate no primeiro posto)
  const leader = arr => (arr[0] && arr[0].count >= 2 && arr[0].count > (arr[1]?.count || 0) ? arr[0] : null)
  return {
    year,
    plays: inYear.length,
    totalMins,
    distinct: gameList.length,
    debuts: gameList.filter(g => first.get(g.key)?.getFullYear() === year),
    champion: leader(winList),
    podium: winList.slice(0, 3),
    gameOfYear: leader(gameList),
    regular: leader(presentList),
  }
}
