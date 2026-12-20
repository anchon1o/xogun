import { locale, tx } from '../i18n'

// Separador «;»: Excel en galego e castelán usa a coma para os decimais e abre
// os CSV con comas nunha soa columna. LibreOffice e Google Sheets detéctano igual.
const SEP = ';'

function csvEscape(value) {
  const str = String(value ?? '')
  if (str.includes(SEP) || str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function downloadCSV(headers, rows, filename) {
  const csv = [headers, ...rows]
    .map(row => row.map(csvEscape).join(SEP))
    .join('\r\n')

  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

// Nome de ficheiro no idioma da app, sen acentos nin espazos («xogun-partidas-xogadas.csv»)
export function csvFilename(...parts) {
  const slug = parts.filter(Boolean).join('-').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return `xogun-${slug || 'export'}.csv`
}

export function exportMatchesToCSV(matches, filename = csvFilename(tx("partidas"))) {
  const headers = [tx("Xogo"), tx("Estado"), tx("Data"), tx("Duración (min)"), tx("Xogadores"), tx("Gañador(es)"), tx("Puntuacións"), tx("Notas")]
  const rows = matches.map(m => {
    const date = m.finished_at || m.planned_at || m.created_at
    const players = (m.match_players || []).map(p => p.profiles?.display_name || p.guest_name || tx("Convidado"))
    const winners = (m.match_players || []).filter(p => p.winner).map(p => p.profiles?.display_name || p.guest_name || tx("Convidado"))
    const scores = (m.match_players || [])
      .map(p => `${p.profiles?.display_name || p.guest_name || tx("Convidado")}:${p.score?.total ?? '—'}`)
      .join(' | ')
    return [
      m.game_name || m.games?.name || tx("Sen xogo"),
      m.status === 'finished' ? tx("Rematada") : m.status === 'planned' ? tx("Planificada") : tx("En curso"),
      date ? new Date(date).toLocaleDateString(locale) : '',
      m.duration_mins ?? '',
      players.join(', '),
      winners.join(', '),
      scores,
      m.notes || '',
    ]
  })
  downloadCSV(headers, rows, filename)
}

/**
 * Exporta a colección persoal completa: estado, puntuación propia,
 * visibilidade e data de alta de cada entrada.
 */
export function exportCollectionToCSV(collection, filename = csvFilename(tx("colección"))) {
  const STATUS_LABELS = { owned: tx("Teño"), wishlist: tx("Quero ter"), played: tx("Xoguei"), favorite: tx("Favorito") }
  const VIS_LABELS = { private: tx("Privada"), friends: tx("Só amigos"), public: tx("Pública") }

  const headers = [tx("Xogo"), tx("Estado"), tx("A miña puntuación"), tx("Visibilidade"), tx("Veces xogado"), tx("Data de alta")]
  const rows = collection.map(entry => [
    entry.games?.name || tx("Xogo descoñecido"),
    STATUS_LABELS[entry.status] || entry.status,
    entry.personal_rating ?? '',
    VIS_LABELS[entry.visibility] || entry.visibility || '',
    entry.times_played ?? 0,
    entry.created_at ? new Date(entry.created_at).toLocaleDateString(locale) : '',
  ])
  downloadCSV(headers, rows, filename)
}

/**
 * Exporta un resumo de estatísticas persoais (as mesmas que se mostran
 * na páxina de Estatísticas) como táboa clave-valor.
 */
export function exportStatsToCSV(stats, filename = csvFilename(tx("estatísticas"))) {
  const headers = [tx("Métrica"), tx("Valor")]
  const rows = [
    [tx("Total de partidas"), stats.totalMatches],
    [tx("Vitorias"), stats.totalWins],
    [tx("Porcentaxe de vitorias"), `${stats.winRate}%`],
    [tx("Racha actual"), stats.winStreak],
    [tx("Racha máxima"), stats.longestWinStreak],
    [tx("Xogo máis xogado"), stats.mostPlayedGame?.name || '—'],
    [tx("Xogos distintos xogados"), stats.gamesPlayed.length],
  ]
  stats.favoriteOpponents.forEach((o, i) => {
    rows.push([tx("Adversario frecuente #{0}", i + 1), tx("{0} ({1} partidas)", o.name, o.count)])
  })
  downloadCSV(headers, rows, filename)
}

/**
 * Exporta a clasificación de Partidas → Clasificación (Plan 14.6):
 * posto, persoa, vitorias, partidas e % de vitorias.
 */
export function exportLeaderboardToCSV(rows, filename = csvFilename(tx("clasificación"))) {
  const headers = [tx("Posto"), tx("Persoa"), tx("Vitorias"), tx("Partidas"), tx("% Vitorias")]
  const data = rows.map((r, i) => [i + 1, r.name, r.wins, r.played, `${Math.round((r.pct || 0) * 100)}%`])
  downloadCSV(headers, data, filename)
}
