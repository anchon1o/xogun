import { Users } from 'lucide-react'
import { tx } from '../../i18n'

// Números de xogadores da caixa que aínda non se probaron (só se o rango é razoable)
export function untriedCounts(game, byPlayers) {
  const min = Number(game?.min_players) || 0
  const max = Number(game?.max_players) || min
  if (!min || !max || max < min || max > 10) return []
  const played = new Set((byPlayers || []).map(c => c.n))
  const out = []
  for (let n = min; n <= max; n++) if (!played.has(n)) out.push(n)
  return out
}

// O número co que máis se xoga (só se destaca claramente: 2+ partidas e sen empate)
export function usualCount(byPlayers) {
  const sorted = [...(byPlayers || [])].sort((a, b) => b.count - a.count)
  if (!sorted[0] || sorted[0].count < 2) return null
  if (sorted[1] && sorted[1].count === sorted[0].count) return null
  return sorted[0].n
}

const playersLabel = n => n === 1 ? tx("En solitario") : tx("{0} xogadores", n)

// Plan 32.1: na ficha → Partidas, «Por número de xogadores»
export default function PlayerCountStats({ game, byPlayers }) {
  const rows = byPlayers || []
  if (!rows.length) return null
  const total = rows.reduce((a, c) => a + c.count, 0)
  if (total < 2) return null
  const usual = usualCount(rows)
  const untried = untriedCounts(game, rows)
  const max = Math.max(1, ...rows.map(c => c.count))
  return (
    <div className="space-y-2">
      <p className="label mb-0 flex items-center gap-1"><Users size={12} className="text-xogun-accent" aria-hidden="true" /> {tx("Por número de xogadores")}</p>
      {usual && (
        <p className="text-sm">
          {usual === 1 ? tx("Xogádelo máis en solitario") : tx("Xogádelo máis a {0}", usual)}
        </p>
      )}
      <ul className="space-y-1.5">
        {rows.map(c => (
          <li key={c.n} className="text-sm">
            <div className="flex items-center gap-2">
              <span className={`w-24 flex-shrink-0 truncate ${c.n === usual ? 'text-xogun-accent' : ''}`}>{playersLabel(c.n)}</span>
              <span className="flex-1 h-2 rounded-full bg-xogun-surface overflow-hidden" aria-hidden="true">
                <span className={`block h-full ${c.n === usual ? 'bg-xogun-accent' : 'bg-xogun-accent/60'}`} style={{ width: `${(c.count / max) * 100}%` }} />
              </span>
              <span className="text-xs text-xogun-muted text-right flex-shrink-0">
                {c.count === 1 ? tx("1 partida") : tx("{0} partidas", c.count)}{c.avgDuration ? ` · ${c.avgDuration}′` : ''}
              </span>
            </div>
            {c.topWinner && (
              <p className="text-[11px] text-xogun-muted pl-[6.5rem] truncate">🏆 {tx("Gaña máis: {0} ({1})", c.topWinner.name, c.topWinner.wins)}</p>
            )}
          </li>
        ))}
      </ul>
      {untried.length > 0 && (
        <p className="text-[11px] text-xogun-muted">
          {tx("Aínda sen probar con: {0}", untried.join(', '))}
        </p>
      )}
    </div>
  )
}
