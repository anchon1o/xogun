// Plan 26.2 · Rivais: con quen xogas máis e o balance de vitorias con cada persoa.
// Calcúlase no cliente coas partidas rematadas que se ven en Partidas (matches + match_players).
// «Eu» = a fila co meu user_id ou co meu nome (o Marcador garda os xogadores como nomes).
// As persoas agrúpanse polo nome amosado (igual ca a Clasificación).
// Nunha partida compartida: gaño eu se eu son gañador e a outra persoa non; gaña ela ao revés;
// se gañamos as dúas (cooperativo, empate) conta como «empate»; sen gañadores só conta como xogada.

const nameOf = p => (p.profiles?.display_name || p.guest_name || '').trim()

export function computeRivals(matches, userId, userName) {
  const me = (userName || '').trim().toLowerCase()
  const isMe = p => (userId && p.user_id === userId) || (me && nameOf(p).toLowerCase() === me)
  const people = new Map()
  for (const m of matches || []) {
    if (m.status !== 'finished') continue
    const players = m.match_players || []
    const mine = players.find(isMe)
    if (!mine) continue
    const seen = new Set()
    for (const p of players) {
      if (p === mine || isMe(p)) continue
      const name = nameOf(p)
      if (!name) continue
      const key = name.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      const r = people.get(key) || { key, name, played: 0, myWins: 0, theirWins: 0, draws: 0, last: 0 }
      r.played++
      if (mine.winner && p.winner) r.draws++
      else if (mine.winner) r.myWins++
      else if (p.winner) r.theirWins++
      const t = new Date(m.finished_at || m.started_at || m.created_at).getTime() || 0
      if (t > r.last) r.last = t
      people.set(key, r)
    }
  }
  const list = [...people.values()].sort((a, b) => b.played - a.played || b.last - a.last || a.name.localeCompare(b.name))
  // Rival máis duro: quen máis che gaña (con 3+ partidas xuntos e balance en contra);
  // «a quen máis lle gañas»: o contrario
  const enough = list.filter(r => r.played >= 3)
  const toughest = enough.filter(r => r.theirWins > r.myWins)
    .sort((a, b) => (b.theirWins - b.myWins) - (a.theirWins - a.myWins) || b.played - a.played)[0] || null
  const easiest = enough.filter(r => r.myWins > r.theirWins)
    .sort((a, b) => (b.myWins - b.theirWins) - (a.myWins - a.theirWins) || b.played - a.played)[0] || null
  return { list, toughest, easiest }
}
