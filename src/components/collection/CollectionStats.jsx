import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Library, Star, Gamepad2, Users } from 'lucide-react'
import { COLLECTION_STATUSES } from '../../hooks/useCollection'
import { tx, locale } from '../../i18n'

const AT_HOME = ['owned', 'favorite']

// Xogos «na casa» que serven para N persoas
function fits(g, n) {
  const min = g?.min_players || 1
  const max = g?.max_players || min
  return min <= n && n <= max
}

function fmt(n) {
  return (Math.round(n * 10) / 10).toLocaleString(locale, { maximumFractionDigits: 1 })
}

/**
 * Plan 23.1 · «A miña colección» en Estatísticas: xogos por estado (ligazóns á colección
 * filtrada), para cantas persoas tes xogos, as túas notas (media, reparto 1–10, mellores)
 * e os máis xogados segundo «veces xogado». Calculado no cliente coa colección xa cargada.
 */
export default function CollectionStats({ collection, onOpen }) {
  const s = useMemo(() => {
    const entries = collection.filter(e => e.games)
    const byStatus = Object.fromEntries(COLLECTION_STATUSES.map(st => [st.id, 0]))
    for (const e of entries) if (e.status in byStatus) byStatus[e.status]++
    const home = entries.filter(e => AT_HOME.includes(e.status))
    const loaned = home.filter(e => e.loaned_to).length
    const players = [
      { key: 'solo', label: tx("En solitario"), n: home.filter(e => fits(e.games, 1)).length },
      { key: 'duo', label: tx("A dúas"), n: home.filter(e => fits(e.games, 2)).length },
      { key: 'four', label: tx("4 persoas"), n: home.filter(e => fits(e.games, 4)).length },
      { key: 'six', label: tx("6 ou máis"), n: home.filter(e => (e.games.max_players || 0) >= 6).length },
      { key: 'short', label: tx("Ata 30 min"), n: home.filter(e => {
        const d = e.games.max_duration || e.games.min_duration
        return d && d <= 30
      }).length },
    ]
    const rated = entries.filter(e => Number(e.personal_rating) > 0)
    const dist = Array.from({ length: 10 }, (_, i) => ({ value: i + 1, count: 0 }))
    for (const e of rated) {
      const v = Math.min(10, Math.max(1, Math.round(Number(e.personal_rating))))
      dist[v - 1].count++
    }
    const avg = rated.length ? rated.reduce((a, e) => a + Number(e.personal_rating), 0) / rated.length : 0
    const best = [...rated].sort((a, b) => Number(b.personal_rating) - Number(a.personal_rating)
      || (b.times_played || 0) - (a.times_played || 0)).slice(0, 3)
    const homeUnrated = home.filter(e => !(Number(e.personal_rating) > 0)).length
    const played = home.filter(e => e.times_played > 0)
      .sort((a, b) => b.times_played - a.times_played || a.games.name.localeCompare(b.games.name))
    const totalPlays = home.reduce((a, e) => a + (e.times_played || 0), 0)
    const neverPlayed = home.filter(e => !(e.times_played > 0)).length
    return { total: entries.length, byStatus, home: home.length, loaned, players, rated, dist, avg, best, homeUnrated, played, totalPlays, neverPlayed }
  }, [collection])

  if (!s.total) return null
  const maxDist = Math.max(...s.dist.map(d => d.count), 1)
  const top = s.played.slice(0, 5)

  return (
    <section className="card space-y-5" aria-labelledby="collection-stats-title">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="collection-stats-title" className="label flex items-center gap-1.5 mb-0">
          <Library size={11} aria-hidden="true" /> {tx("A miña colección")}
        </h2>
        <span className="text-xs text-xogun-muted">{s.total === 1 ? tx("1 xogo") : tx("{0} xogos", s.total)}</span>
      </div>

      {/* Por estado: cada un abre a colección filtrada */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {COLLECTION_STATUSES.map(st => (
          <Link key={st.id} to={`/catalogo?ver=coleccion&estado=${st.id}`}
            className="rounded-xl border border-xogun-border bg-xogun-surface px-3 py-2.5 flex items-center gap-2 hover:border-xogun-accent transition-colors"
            aria-label={tx("{0}: {1} · ver na colección", st.label, s.byStatus[st.id])}>
            <span className="text-lg" aria-hidden="true">{st.emoji}</span>
            <span className="flex-1 min-w-0">
              <span className="block text-[11px] text-xogun-muted truncate">{st.label}</span>
              <span className="block font-display text-xl text-xogun-accent leading-tight">{s.byStatus[st.id]}</span>
            </span>
          </Link>
        ))}
      </div>
      {s.loaned > 0 && (
        <Link to="/catalogo?ver=coleccion&estado=prestados" className="block text-xs text-xogun-accent -mt-3">
          📦 {s.loaned === 1 ? tx("1 prestado agora") : tx("{0} prestados agora", s.loaned)}
        </Link>
      )}

      {/* Para cantas persoas */}
      {s.home > 0 && (
        <div>
          <p className="text-xs text-xogun-muted mb-2 flex items-center gap-1.5">
            <Users size={12} aria-hidden="true" />
            {s.home === 1 ? tx("Na casa tes 1 xogo. Serve…") : tx("Na casa tes {0} xogos. Serven…", s.home)}
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {s.players.map(p => (
              <li key={p.key} className="badge border-xogun-border text-xogun-text">
                {p.label} <span className="text-xogun-accent font-bold ml-1">{p.n}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* As túas notas */}
      <div>
        <p className="text-xs text-xogun-muted mb-2 flex items-center gap-1.5">
          <Star size={12} aria-hidden="true" /> {tx("As túas notas")}
        </p>
        {s.rated.length === 0 ? (
          <p className="text-sm text-xogun-muted">{tx("Aínda non lle deches nota a ningún xogo da colección. Valóraos desde a súa ficha.")}</p>
        ) : (
          <>
            <div className="flex items-end gap-4 mb-3">
              <div>
                <span className="font-display text-3xl text-xogun-accent">{fmt(s.avg)}</span>
                <span className="text-xs text-xogun-muted"> / 10</span>
              </div>
              <p className="text-xs text-xogun-muted pb-1">
                {tx("media de {0} con nota", s.rated.length === 1 ? tx("1 xogo") : tx("{0} xogos", s.rated.length))}
                {s.homeUnrated > 0 && <><br />{s.homeUnrated === 1 ? tx("1 dos que tes está sen nota") : tx("{0} dos que tes están sen nota", s.homeUnrated)}</>}
              </p>
            </div>
            <ul className="flex items-end gap-1 h-16" aria-label={tx("Reparto das túas notas")}>
              {s.dist.map(d => (
                <li key={d.value} className="flex-1 min-w-0 flex flex-col items-center gap-0.5"
                  aria-label={d.count === 1 ? tx("Nota {0}: 1 xogo", d.value) : tx("Nota {0}: {1} xogos", d.value, d.count)}>
                  <div className="w-full rounded-t" aria-hidden="true"
                    style={d.count
                      ? { height: `${Math.max(6, (d.count / maxDist) * 44)}px`, backgroundColor: 'var(--xogun-accent)', opacity: 0.7 }
                      : { height: '2px', backgroundColor: 'var(--xogun-border)' }} />
                  <span className={`text-[10px] ${d.count ? 'text-xogun-text' : 'text-xogun-muted'}`} aria-hidden="true">{d.value}</span>
                </li>
              ))}
            </ul>
            {s.best.length > 0 && (
              <div className="mt-3">
                <p className="text-[11px] text-xogun-muted mb-1">{tx("As túas mellores notas")}</p>
                <ul className="space-y-1">
                  {s.best.map(e => (
                    <li key={e.game_id}>
                      <button onClick={() => onOpen?.(e.games)}
                        className="w-full flex items-center gap-2 text-left py-1 rounded-lg hover:bg-xogun-surface">
                        <span className="text-sm flex-1 truncate">{e.games.name}</span>
                        <span className="text-xs text-xogun-accent font-bold">{fmt(Number(e.personal_rating))}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </div>

      {/* Os máis xogados da colección (veces xogado) */}
      {s.home > 0 && (
        <div>
          <p className="text-xs text-xogun-muted mb-2 flex items-center gap-1.5">
            <Gamepad2 size={12} aria-hidden="true" /> {tx("Os que máis sacas á mesa")}
          </p>
          {top.length === 0 ? (
            <p className="text-sm text-xogun-muted">{tx("Aínda non hai veces xogado. Súmanse ao gardar unha partida no Marcador ou co +/− da colección.")}</p>
          ) : (
            <ul className="space-y-1">
              {top.map(e => (
                <li key={e.game_id}>
                  <button onClick={() => onOpen?.(e.games)}
                    className="w-full flex items-center gap-2 text-left py-1 rounded-lg hover:bg-xogun-surface"
                    aria-label={tx("{0}: {1} veces", e.games.name, e.times_played)}>
                    <span className="text-sm flex-1 truncate">{e.games.name}</span>
                    <span className="flex-1 max-w-32 h-2 bg-xogun-surface rounded-full overflow-hidden" aria-hidden="true">
                      <span className="block h-full bg-xogun-accent rounded-full" style={{ width: `${(e.times_played / top[0].times_played) * 100}%` }} />
                    </span>
                    <span className="text-xogun-muted text-xs w-6 text-right" aria-hidden="true">{e.times_played}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="text-[11px] text-xogun-muted mt-2">
            {s.totalPlays > 0 && <>{s.totalPlays === 1 ? tx("xogados 1 vez en total") : tx("xogados {0} veces en total", s.totalPlays)} · </>}
            {s.neverPlayed === 0 ? tx("todos os teus xogos saíron xa á mesa")
              : s.neverPlayed === 1 ? tx("1 xogo teu sen estrear") : tx("{0} xogos teus sen estrear", s.neverPlayed)}
          </p>
        </div>
      )}
    </section>
  )
}
