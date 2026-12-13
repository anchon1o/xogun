// Torneos sinxelos (Plan 6.2 e 7.3): emparellamentos 1 contra 1, mesas de 3+ e resultados.
// Un torneo: { id, name, format: 'league' | 'knockout' | 'tables', players: [nomes], rounds: [[pairing]], status, champion }
// pairing 1 contra 1: { id, a, b (null = descansa / pasa directo), winner: 'a' | 'b' | 'draw' | null, match_id }
// mesa (7.3): { id, table: [nomes], places: { nome: posto (1 = primeiro; empates = mesmo posto) } | null, match_id }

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

// ── Mesas (Plan 7.3): todos xogan en cada rolda, repartidos en mesas de 3+ ──
// Recoñécese tamén polas roldas (por se a base de datos aínda garda o formato como 'league')
export const isTables = t => t?.format === 'tables' || Array.isArray(t?.rounds?.[0]?.[0]?.table)
// Puntos por posto: 1º 3, 2º 2, 3º 1, o resto 0 (empatados = mesmos puntos)
export const tablePoints = place => Math.max(0, 4 - place)

// Tamaños das mesas: como moito o desexado (salvo que non dea) e nunca de menos de 3 (se hai 3+)
export function tableSizes(n, size = 4) {
  let count = Math.max(1, Math.ceil(n / size))
  if (n >= 3) count = Math.min(count, Math.floor(n / 3))
  count = Math.max(1, count)
  const base = Math.floor(n / count), extra = n % count
  return Array.from({ length: count }, (_, i) => base + (i < extra ? 1 : 0))
}

// Xera as roldas buscando que se repitan o menos posible as mesmas persoas xuntas
export function tablesRounds(players, size = 4, count = 3) {
  const sizes = tableSizes(players.length, size)
  const met = new Map()
  const key = (x, y) => (x < y ? `${x}\u0000${y}` : `${y}\u0000${x}`)
  const rounds = []
  for (let r = 0; r < count; r++) {
    let best = null, bestCost = Infinity
    for (let attempt = 0; attempt < 200 && bestCost > 0; attempt++) {
      const list = shuffle(players)
      const tables = []
      let i = 0
      for (const s of sizes) { tables.push(list.slice(i, i + s)); i += s }
      let cost = 0
      for (const tb of tables) for (let a = 0; a < tb.length; a++) for (let b = a + 1; b < tb.length; b++) {
        const m = met.get(key(tb[a], tb[b])) || 0
        cost += m * m
      }
      if (cost < bestCost) { best = tables; bestCost = cost }
    }
    for (const tb of best) for (let a = 0; a < tb.length; a++) for (let b = a + 1; b < tb.length; b++) {
      const k = key(tb[a], tb[b]); met.set(k, (met.get(k) || 0) + 1)
    }
    rounds.push(best.map(table => ({ id: pid(), table, places: null, match_id: null })))
  }
  return rounds
}

// Postos a partir do Marcador: gañadores 1º; o resto pola puntuación (iguais = mesmo posto)
export function placesFromResult(names, winners = [], scores = {}) {
  const norm = s => (s || '').trim().toLowerCase()
  const won = new Set(winners.map(norm))
  const scoreOf = n => {
    const k = Object.keys(scores).find(x => norm(x) === norm(n))
    return k != null ? Number(scores[k]) || 0 : 0
  }
  const winnersHere = names.filter(n => won.has(norm(n)))
  const rest = names.filter(n => !won.has(norm(n))).sort((x, y) => scoreOf(y) - scoreOf(x))
  const places = {}
  winnersHere.forEach(n => { places[n] = 1 })
  let pos = winnersHere.length + 1
  rest.forEach((n, i) => {
    if (i > 0 && scoreOf(n) === scoreOf(rest[i - 1])) places[n] = places[rest[i - 1]]
    else places[n] = winnersHere.length ? pos + i : i + 1
  })
  return places
}

export function tablesStandings(t) {
  const rows = new Map(t.players.map(name => [name, { name, played: 0, wins: 0, points: 0 }]))
  for (const round of t.rounds || []) {
    for (const p of round) {
      if (!p.table || !p.places) continue
      for (const name of p.table) {
        const row = rows.get(name), place = p.places[name]
        if (!row || !place) continue
        row.played++
        if (place === 1) row.wins++
        row.points += tablePoints(place)
      }
    }
  }
  return [...rows.values()].sort((x, y) => y.points - x.points || y.wins - x.wins || x.played - y.played || x.name.localeCompare(y.name))
}

export function createRounds(format, players, opts = {}) {
  if (format === 'tables') return tablesRounds(players, opts.tableSize, opts.roundsCount)
  return format === 'league' ? leagueRounds(players) : knockoutFirstRound(players)
}

export const winnerName = p => (p.winner === 'a' ? p.a : p.winner === 'b' ? p.b : null)
export const isDone = p => (p.table ? !!p.places : !!p.winner)
// Partidas que hai que xogar (sen descansos nin «pasa directo»)
export const isPlayable = p => (p.table ? true : p.b !== null)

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
  if (isTables(t)) {
    const allDone = rounds.every(r => r.every(isDone))
    let champion = null
    if (allDone) {
      const table = tablesStandings({ ...t, rounds })
      const top = table[0]
      champion = top ? table.filter(r => r.points === top.points && r.wins === top.wins).map(r => r.name).join(' / ') : null
    }
    return { ...t, rounds, status: allDone ? 'finished' : 'active', champion }
  }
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
  return t.format === 'league' || isTables(t) || roundIndex === (t.rounds || []).length - 1
}

// winner: 'a' | 'b' | 'draw' | null nos 1 contra 1; nas mesas, o obxecto de postos (ou null para borrar)
export function setResult(t, pairingId, winner, matchId = null) {
  if (isTables(t)) {
    const rounds = (t.rounds || []).map(r => r.map(p =>
      p.id === pairingId ? { ...p, places: winner && typeof winner === 'object' ? winner : null, match_id: matchId ?? p.match_id ?? null } : p))
    return advance({ ...t, rounds })
  }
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

export const tableLabel = (index, tx) => tx("Mesa {0}", index + 1)

export function roundLabel(t, index, tx) {
  if (t.format === 'knockout') {
    const n = (t.rounds?.[index] || []).length
    if (n === 1) return tx("Final")
    if (n === 2) return tx("Semifinais")
    if (n === 4) return tx("Cuartos de final")
  }
  return tx("Rolda {0}", index + 1)
}
