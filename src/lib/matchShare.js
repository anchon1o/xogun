import { tx, locale } from '../i18n'
import { shareOrCopy } from './share'

// Texto para compartir o resultado dunha partida (Plan 16.2): xogo, data, postos
// (mesmos puntos = mesmo posto), gañador, duración e ligazón á foto da mesa.
// players: [{ name, total (número ou null), winner }]
export function matchShareText({ gameName, date, players = [], durationMins, photoUrl }) {
  const lines = []
  const when = date ? new Date(date).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' }) : ''
  lines.push(`🎲 ${gameName || tx("Partida")}${when ? ` · ${when}` : ''}`)

  const winners = players.filter(p => p.winner).map(p => p.name)
  if (winners.length === 1) lines.push(tx("🏆 Gañou {0}", winners[0]))
  else if (winners.length > 1) lines.push(tx("🏆 Gañaron {0}", winners.join(', ')))

  const scored = players.some(p => typeof p.total === 'number')
  const sorted = [...players].sort((a, b) => scored
    ? (b.total ?? -Infinity) - (a.total ?? -Infinity)
    : Number(!!b.winner) - Number(!!a.winner))
  let place = 0, prev
  sorted.forEach((p, i) => {
    const key = scored ? p.total : !!p.winner
    if (i === 0 || key !== prev) place = i + 1
    prev = key
    const pts = scored && typeof p.total === 'number' ? ` — ${p.total}` : ''
    lines.push(`${scored ? `${place}. ` : '• '}${p.name}${pts}${p.winner ? ' 🏆' : ''}`)
  })

  if (durationMins) lines.push(`⏱ ${durationMins} min`)
  if (photoUrl) lines.push(tx("📷 Foto da mesa: {0}", photoUrl))
  lines.push('— Xōgun')
  return lines.join('\n')
}

// Comparte (menú do móbil) ou copia; devolve o mesmo ca shareOrCopy.
export function shareMatch(data) {
  return shareOrCopy(matchShareText(data), { title: data.gameName || 'Xōgun' })
}
