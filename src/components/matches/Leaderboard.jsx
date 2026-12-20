import { useMemo } from 'react'
import { Trophy, Crown, Download } from 'lucide-react'
import { exportLeaderboardToCSV, csvFilename } from '../../lib/exportMatches'
import { tx, locale } from '../../i18n'

// Clasificación (Fase 6.1): calcúlase no cliente a partir das partidas rematadas
// que xa se ven en Partidas (matches + match_players), sen táboas novas.
// - Por persoa: partidas, vitorias e % de vitorias (orde: vitorias, %, menos partidas).
// - Sen filtro de xogo: «Campións por xogo» (quen máis gañou en cada xogo con 2+ partidas).
// - Grupo: só conta as partidas con 2+ membros do grupo e só amosa os membros.
//   Un xogador é membro se a súa conta está no grupo ou se o seu nome coincide co dun membro
//   (no Marcador os xogadores gárdanse como nomes de convidado).

const playerName = p => p.profiles?.display_name || p.guest_name || tx("Convidado")
const personKey = p => playerName(p).trim().toLowerCase()
const MEDALS = ['🥇', '🥈', '🥉']

export default function Leaderboard({ matches, group, gameFiltered, gameName, onPickGame, gameKey, gameLabel }) {
  const { rows, champions, total } = useMemo(() => {
    const memberIds = new Set((group?.members || []).map(m => m.id))
    const memberNames = new Set((group?.members || []).map(m => (m.display_name || '').trim().toLowerCase()).filter(Boolean))
    const isMember = p => !group || (p.user_id && memberIds.has(p.user_id)) || memberNames.has(personKey(p))

    const done = matches.filter(m => m.status === 'finished' && (m.match_players || []).length > 0)
      .filter(m => !group || (m.match_players || []).filter(isMember).length >= 2)

    const people = new Map()
    const perGame = new Map()
    for (const m of done) {
      const gk = gameKey(m)
      for (const p of m.match_players) {
        if (!isMember(p)) continue
        const k = personKey(p)
        const r = people.get(k) || { key: k, name: playerName(p), played: 0, wins: 0 }
        r.played++
        if (p.winner) r.wins++
        people.set(k, r)
        if (gk && p.winner) {
          const g = perGame.get(gk) || { key: gk, label: gameLabel(m), matches: new Set(), wins: new Map() }
          g.wins.set(k, { name: playerName(p), n: (g.wins.get(k)?.n || 0) + 1 })
          perGame.set(gk, g)
        }
      }
      if (gk) {
        const g = perGame.get(gk) || { key: gk, label: gameLabel(m), matches: new Set(), wins: new Map() }
        g.matches.add(m.id)
        perGame.set(gk, g)
      }
    }

    const rows = [...people.values()]
      .map(r => ({ ...r, pct: r.played ? r.wins / r.played : 0 }))
      .sort((a, b) => b.wins - a.wins || b.pct - a.pct || a.played - b.played || a.name.localeCompare(b.name, locale))

    const champions = [...perGame.values()]
      .filter(g => g.matches.size >= 2 && g.wins.size > 0)
      .map(g => {
        const sorted = [...g.wins.values()].sort((a, b) => b.n - a.n)
        const best = sorted[0].n
        return { key: g.key, label: g.label, played: g.matches.size, best, leaders: sorted.filter(w => w.n === best).map(w => w.name) }
      })
      .sort((a, b) => b.played - a.played || a.label.localeCompare(b.label, locale))

    return { rows, champions, total: done.length }
  }, [matches, group, gameKey, gameLabel])

  if (!total) {
    return (
      <div className="text-center py-12 text-xogun-muted text-sm">
        {group ? tx("Aínda non hai partidas rematadas con 2 ou máis persoas deste grupo.") : tx("Aínda non hai partidas rematadas para facer a clasificación.")}
      </div>
    )
  }

  const pct = v => `${Math.round(v * 100)} %`

  return (
    <div className="space-y-4">
      <div className="card p-0 overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <p className="text-sm font-medium flex items-center gap-1.5"><Trophy size={14} className="text-xogun-accent" />{tx("Clasificación")}</p>
          <p className="text-[11px] text-xogun-muted">{total === 1 ? tx("1 partida") : tx("{0} partidas", total)}</p>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[11px] text-xogun-muted border-y border-xogun-border">
              <th scope="col" className="text-left font-normal py-1.5 pl-4 w-8">#</th>
              <th scope="col" className="text-left font-normal py-1.5">{tx("Persoa")}</th>
              <th scope="col" className="text-right font-normal py-1.5 px-2" title={tx("Vitorias")}>{tx("Vit.")}</th>
              <th scope="col" className="text-right font-normal py-1.5 px-2" title={tx("Partidas")}>{tx("Part.")}</th>
              <th scope="col" className="text-right font-normal py-1.5 pr-4">%</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.key} className={`border-b border-xogun-border/50 last:border-0 ${i === 0 && r.wins > 0 ? 'bg-xogun-accent/10' : ''}`}>
                <td className="py-2 pl-4 text-xogun-muted">{r.wins > 0 && i < 3 ? MEDALS[i] : i + 1}</td>
                <td className={`py-2 truncate max-w-[9rem] ${i === 0 && r.wins > 0 ? 'text-xogun-accent font-medium' : ''}`}>{r.name}</td>
                <td className="py-2 px-2 text-right font-display font-bold">{r.wins}</td>
                <td className="py-2 px-2 text-right text-xogun-muted">{r.played}</td>
                <td className="py-2 pr-4 text-right">
                  <span className="inline-flex items-center gap-1.5 justify-end">
                    <span className="hidden sm:inline-block w-12 h-1.5 rounded-full bg-xogun-border overflow-hidden" aria-hidden="true">
                      <span className="block h-full bg-xogun-accent" style={{ width: pct(r.pct).replace(' ', '') }} />
                    </span>
                    {pct(r.pct)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center gap-2 px-4 py-2 border-t border-xogun-border">
          <p className="text-[11px] text-xogun-muted flex-1">
            {tx("Orde: vitorias, despois % de vitorias. Conta as partidas rematadas que ves en Partidas.")}
          </p>
          <button onClick={() => exportLeaderboardToCSV(rows, csvFilename(tx("clasificación"), group?.name, gameFiltered && gameName))}
            className="btn-ghost text-xs flex items-center gap-1.5 -mr-2 min-h-[36px] flex-shrink-0">
            <Download size={13} /> {tx("Exportar CSV")}
          </button>
        </div>
      </div>

      {!gameFiltered && champions.length > 0 && (
        <div className="card">
          <p className="text-sm font-medium flex items-center gap-1.5 mb-2"><Crown size={14} className="text-xogun-accent" />{tx("Campións por xogo")}</p>
          <ul className="divide-y divide-xogun-border/50">
            {champions.map(c => (
              <li key={c.key}>
                <button onClick={() => onPickGame(c.key)} className="w-full flex items-center gap-2 py-2 min-h-[44px] text-left hover:text-xogun-accent">
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm truncate">{c.label}</span>
                    <span className="block text-[11px] text-xogun-muted">{tx("{0} partidas", c.played)}</span>
                  </span>
                  <span className="text-xs text-right flex-shrink-0 max-w-[50%]">
                    <span className="text-xogun-accent">{c.leaders.join(', ')}</span>
                    <span className="text-xogun-muted"> · {c.best === 1 ? tx("1 vitoria") : tx("{0} vitorias", c.best)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-xogun-muted mt-1">{tx("Xogos con 2 ou máis partidas. Toca un para ver a súa clasificación.")}</p>
        </div>
      )}
    </div>
  )
}
