import { useMemo, useState } from 'react'
import { CalendarHeart, Share2, Copy } from 'lucide-react'
import { yearSummary, yearsWithPlays, fmtHours } from '../../lib/yearInGames'
import { shareOrCopy, canNativeShare } from '../../lib/share'
import { useToast } from '../../contexts/ToastContext'
import { tx, locale } from '../../i18n'

function monthName(i) {
  try {
    const s = new Date(2000, i, 1).toLocaleDateString(locale, { month: 'long' })
    return s.charAt(0).toUpperCase() + s.slice(1)
  } catch { return String(i + 1) }
}

const plural = (n, one, many) => (n === 1 ? tx(one) : tx(many, n))

export function yearShareText(s) {
  const lines = [`🎲 ${tx("O meu {0} en xogos", s.year)}`]
  lines.push(`${plural(s.plays, "1 partida", "{0} partidas")}${s.totalMins ? ` · ⏱️ ${fmtHours(s.totalMins)}` : ''} · ${plural(s.distinct, "1 xogo", "{0} xogos")}`)
  if (s.debuts.length) lines.push(`✨ ${plural(s.debuts.length, "1 xogo estreado", "{0} xogos estreados")}`)
  if (s.wins) lines.push(`🏆 ${tx("{0} vitorias ({1} %)", s.wins, s.winRate)}`)
  if (s.top) lines.push(`🥇 ${tx("O máis xogado")}: ${s.top.name} (${s.top.count})`)
  if (s.best) lines.push(`⭐ ${tx("Mellor nota")}: ${s.best.name} (${s.best.rating}/10)`)
  if (s.partner) lines.push(`🤝 ${tx("Con quen máis xoguei")}: ${s.partner.name} (${s.partner.played})`)
  if (s.busiest) lines.push(`🗓️ ${tx("Mes máis xogón")}: ${monthName(s.busiest.month)}`)
  lines.push('— Xōgun')
  return lines.join('\n')
}

function Tile({ value, label }) {
  return (
    <div className="rounded-lg bg-xogun-surface/60 px-2 py-2 text-center min-w-0">
      <div className="font-display text-2xl text-xogun-accent leading-tight truncate">{value}</div>
      <div className="text-[11px] text-xogun-muted leading-tight">{label}</div>
    </div>
  )
}

function Line({ icon, label, children, onClick }) {
  const body = (
    <>
      <span aria-hidden="true" className="w-5 text-center flex-shrink-0">{icon}</span>
      <span className="text-xogun-muted flex-shrink-0">{label}</span>
      <span className="min-w-0 text-xogun-text">{children}</span>
    </>
  )
  return (
    <li>
      {onClick
        ? <button type="button" onClick={onClick} className="w-full flex items-baseline gap-1.5 text-sm text-left py-1 hover:text-xogun-accent">{body}</button>
        : <span className="flex items-baseline gap-1.5 text-sm py-0.5">{body}</span>}
    </li>
  )
}

/**
 * Plan 49.1 · «O teu ano en xogos» (Estatísticas): partidas, horas, xogos distintos e
 * estreados, vitorias, o máis xogado, a mellor nota, con quen máis xogaches e o mes
 * máis xogón, con «Compartir». Selector de ano se hai partidas en varios anos.
 * Sen partidas rematadas nas que xogases, non sae.
 */
export default function YearInGames({ matches, collection, userId, userName, onOpen }) {
  const toast = useToast()
  const { years, defaultYear } = useMemo(() => yearsWithPlays(matches, userId, userName), [matches, userId, userName])
  const [picked, setPicked] = useState(null)
  const year = picked && years.includes(picked) ? picked : defaultYear
  const s = useMemo(() => yearSummary(matches, collection, { userId, userName, year }),
    [matches, collection, userId, userName, year])
  const [showDebuts, setShowDebuts] = useState(false)

  if (!years.length || !s.plays) return null
  const native = canNativeShare()
  const Icon = native ? Share2 : Copy

  async function share() {
    const r = await shareOrCopy(yearShareText(s), { title: tx("O meu {0} en xogos", s.year) })
    if (r === 'copied') toast.success(tx("Resumo copiado: pégao no grupo"))
    else if (r === 'failed') toast.error(tx("Non se puido copiar"))
  }

  const open = g => (g?.game && onOpen ? () => onOpen(g.game) : undefined)
  const debutNames = s.debuts.map(g => g.name)

  return (
    <section className="card space-y-3 border-xogun-accent/40 bg-xogun-accent/5" aria-labelledby="year-in-games-title">
      <div className="flex items-center justify-between gap-2">
        <h2 id="year-in-games-title" className="font-display text-lg text-xogun-accent flex items-center gap-2 min-w-0">
          <CalendarHeart size={18} aria-hidden="true" className="flex-shrink-0" />
          <span className="truncate">{tx("O teu {0} en xogos", s.year)}</span>
        </h2>
        <button type="button" onClick={share} className="btn-secondary text-xs flex items-center gap-1 px-2.5 py-1.5 flex-shrink-0">
          <Icon size={12} aria-hidden="true" /> {native ? tx("Compartir") : tx("Copiar")}
        </button>
      </div>

      {years.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={tx("Ano")}>
          {years.map(y => (
            <button key={y} type="button" onClick={() => { setPicked(y); setShowDebuts(false) }} aria-pressed={y === year}
              className={`text-xs px-3 py-1.5 rounded-full border ${y === year ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-accent' : 'border-xogun-border text-xogun-muted'}`}>
              {y}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Tile value={s.plays} label={s.plays === 1 ? tx("partida") : tx("partidas")} />
        <Tile value={s.totalMins ? fmtHours(s.totalMins) : '—'} label={tx("xogando")} />
        <Tile value={s.distinct} label={s.distinct === 1 ? tx("xogo distinto") : tx("xogos distintos")} />
        <Tile value={s.debuts.length} label={s.debuts.length === 1 ? tx("estreado") : tx("estreados")} />
      </div>

      <ul className="space-y-0.5">
        {s.wins > 0 && (
          <Line icon="🏆" label={tx("Vitorias:")}>{tx("{0} de {1} ({2} %)", s.wins, s.plays, s.winRate)}</Line>
        )}
        {s.top && (
          <Line icon="🥇" label={tx("O máis xogado:")} onClick={open(s.top)}>
            {s.top.name} · {plural(s.top.count, "1 partida", "{0} partidas")}
          </Line>
        )}
        {s.best && (
          <Line icon="⭐" label={tx("Mellor nota:")} onClick={open(s.best)}>{s.best.name} · {s.best.rating}/10</Line>
        )}
        {s.partner && (
          <Line icon="🤝" label={tx("Con quen máis xogaches:")}>
            {s.partner.name} · {plural(s.partner.played, "1 partida", "{0} partidas")}
            {(s.partner.myWins + s.partner.theirWins) > 0 && ` (${tx("ti {0} – {1}", s.partner.myWins, s.partner.theirWins)})`}
          </Line>
        )}
        {s.busiest && (
          <Line icon="🗓️" label={tx("Mes máis xogón:")}>{monthName(s.busiest.month)} · {plural(s.busiest.count, "1 partida", "{0} partidas")}</Line>
        )}
        {s.added > 0 && (
          <Line icon="📦" label={tx("Á colección:")}>{plural(s.added, "1 xogo novo", "{0} xogos novos")}</Line>
        )}
      </ul>

      {debutNames.length > 0 && (
        <div className="text-xs text-xogun-muted">
          <span>✨ {tx("Estreados:")} </span>
          {showDebuts || debutNames.length <= 6
            ? debutNames.join(', ')
            : <>
                {debutNames.slice(0, 5).join(', ')}{' '}
                <button type="button" onClick={() => setShowDebuts(true)} className="text-xogun-accent underline">
                  {tx("e {0} máis", debutNames.length - 5)}
                </button>
              </>}
        </div>
      )}
    </section>
  )
}
