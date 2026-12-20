// Roldas do Marcador (15.1): cada xogador garda os puntos de cada rolda en
// `scores` (no Marcador) ou en `match_players.score.rounds` (partida gardada).

const num = v => Number(v) || 0

// Totais acumulados rolda a rolda: [0, r1, r1+r2, …] (o 0 é o punto de partida)
export function cumulative(rounds = []) {
  const out = [0]
  for (const r of rounds) out.push(out[out.length - 1] + num(r))
  return out
}

// Hai evolución que debuxar se alguén ten polo menos 2 roldas
export function hasRoundHistory(players = []) {
  return players.some(p => Array.isArray(p.rounds) && p.rounds.length >= 2)
}

// Xogadores dunha partida gardada → { name, color, rounds }.
// Só se as roldas suman o total gardado (se se editou o total en Partidas, a gráfica mentiría).
export function roundsFromMatchPlayers(matchPlayers = [], nameOf = p => p.guest_name || '') {
  const list = matchPlayers
    .filter(p => Array.isArray(p.score?.rounds) && p.score.rounds.length > 0)
    .map(p => ({ name: nameOf(p), color: p.player_color, rounds: p.score.rounds.map(num), total: p.score.total }))
  if (!list.length) return []
  const consistent = list.every(p => typeof p.total !== 'number' || p.rounds.reduce((a, b) => a + b, 0) === p.total)
  return consistent ? list : []
}

// Quen fixo máis puntos en cada rolda (índices dos xogadores); [] se empate total ou só un valor
export function roundLeaders(players = [], roundIndex) {
  const vals = players.map(p => p.rounds?.[roundIndex])
  const present = vals.filter(v => v != null)
  if (present.length < 2) return []
  const max = Math.max(...present.map(num))
  const idx = vals.map((v, i) => (v != null && num(v) === max ? i : -1)).filter(i => i >= 0)
  return idx.length === present.length ? [] : idx
}
