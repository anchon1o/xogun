// Torneos sinxelos (Plan 6.2): emparellamentos 1 contra 1 e resultados.
// Un torneo: { id, name, format: 'league' | 'knockout', players: [nomes], rounds: [[pairing]], status, champion }
// pairing: { id, a, b (null = descansa / pasa directo), winner: 'a' | 'b' | 'draw' | null, match_id }

const pid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2))

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Todos contra todos (método do círculo). Con número impar, un descansa en cada rolda.
export function leagueRounds(players) {
  const list = shuffle(players)
  if (list.length % 2) list.push(null)
  const n = list.length
  const rounds = []
  for (let r = 0; r < n - 1; r++) {
    const round = []
    for (let i = 0; i < n / 2; i++) {
      let a = list[i], b = list[n - 1 - i]
      if (a === null) { a = b; b = null }
      if (r % 2 && b !== null) [a, b] = [b, a]   // alternar quen vai primeiro
      round.push({ id: pid(), a, b, winner: b === null ? 'a' : null, match_id: null })
    }
    // os descansos ao final
    round.sort((x, y) => (x.b === null) - (y.b === null))
    rounds.push(round)
    // rotar todos menos o primeiro
    list.splice(1, 0, list.pop())
  }
  return rounds
}

// Eliminatoria: completa ata a potencia de 2 seguinte con «pasa directo»
export function knockoutFirstRound(players) {
  const list = shuffle(players)
  let size = 1
  while (size < list.length) size *= 2
  const round = []
  for (let i = 0; i < size / 2; i++) {
    const a = list[i], b = list[size - 1 - i] ?? null
    round.push({ id: pid(), a, b, winner: b === null ? 'a' : null, match_id: null })
  }
  return [round]
}

export function createRounds(format, players) {
  return format === 'league' ? leagueRounds(players) : knockoutFirstRound(players)
}

export const winnerName = p => (p.winner === 'a' ? p.a : p.winner === 'b' ? p.b : null)
export const isDone = p => !!p.winner

export function leagueStandings(t) {
  const rows = new Map(t.players.map(name => [name, { name, played: 0, wins: 0, draws: 0, losses: 0, points: 0 }]))
  for (const round of t.rounds || []) {
    for (const p of round) {
      if (p.b === null || !p.winner) continue
      const A = rows.get(p.a), B = rows.get(p.b)
      if (!A || !B) continue
      A.played++; B.played++
      if (p.winner === 'draw') { A.draws++; B.draws++; A.points++; B.points++ }
      else {
        const [w, l] = p.winner === 'a' ? [A, B] : [B, A]
        w.wins++; w.points += 3; l.losses++
      }
    }
  }
  return [...rows.values()].sort((x, y) => y.points - x.points || y.wins - x.wins || x.played - y.played || x.name.localeCompare(y.name))
}

// Recalcula o estado: na eliminatoria crea a rolda seguinte cando a última está completa
export function advance(t) {
  const rounds = (t.rounds || []).map(r => r.map(p => ({ ...p })))
  if (t.format === 'league') {
    const allDone = rounds.every(r => r.every(isDone))
    let champion = null
    if (allDone) {
      const table = leagueStandings({ ...t, rounds })
      const top = table[0]
      champion = table.filter(r => r.points === top.points && r.wins === top.wins).map(r => r.name).join(' / ')
    }
    return { ...t, rounds, status: allDone ? 'finished' : 'active', champion }
  }
  const last = rounds[rounds.length - 1] || []
  if (!last.length || !last.every(isDone)) return { ...t, rounds, status: 'active', champion: null }
  const winners = last.map(winnerName).filter(Boolean)
  if (winners.length <= 1) return { ...t, rounds, status: 'finished', champion: winners[0] || null }
  const next = []
  for (let i = 0; i < winners.length; i += 2) {
    const a = winners[i], b = winners[i + 1] ?? null
    next.push({ id: pid(), a, b, winner: b === null ? 'a' : null, match_id: null })
  }
  return { ...t, rounds: [...rounds, next], status: 'active', champion: null }
}

// Pódese cambiar un resultado? Liga: sempre. Eliminatoria: só na última rolda.
export function canEdit(t, roundIndex) {
  return t.format === 'league' || roundIndex === (t.rounds || []).length - 1
}

export function setResult(t, pairingId, winner, matchId = null) {
  if (t.format === 'knockout' && winner === 'draw') winner = null   // na eliminatoria non hai empates
  const rounds = (t.rounds || []).map(r => r.map(p =>
    p.id === pairingId ? { ...p, winner: winner || null, match_id: matchId ?? p.match_id ?? null } : p))
  return advance({ ...t, rounds })
}

export function findPairing(t, pairingId) {
  for (let r = 0; r < (t.rounds || []).length; r++) {
    const p = t.rounds[r].find(x => x.id === pairingId)
    if (p) return { round: r, pairing: p }
  }
  return null
}

export function roundLabel(t, index, tx) {
  if (t.format === 'knockout') {
    const n = (t.rounds?.[index] || []).length
    if (n === 1) return tx("Final")
    if (n === 2) return tx("Semifinais")
    if (n === 4) return tx("Cuartos de final")
  }
  return tx("Rolda {0}", index + 1)
}
