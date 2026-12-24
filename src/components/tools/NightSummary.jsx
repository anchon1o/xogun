import { Trophy, Clock, Share2, Copy } from 'lucide-react'
import { nightSummary } from '../../lib/nightPlan'
import { shareOrCopy, canNativeShare } from '../../lib/share'
import { useToast } from '../../contexts/ToastContext'
import { tx, locale } from '../../i18n'

// Plan 35.1 «Resumo da noite»: as partidas gardadas no Marcador durante a
// «Orde da noite», quen gañou cada unha, o tempo xogado e quen gañou máis,
// con «Compartir» (WhatsApp… no móbil; copiar no ordenador).
export function fmtNightMins(m) {
  if (!m) return ''
  const h = Math.floor(m / 60), r = m % 60
  return h ? (r ? `${h} h ${r} min` : `${h} h`) : `${r} min`
}

export function nightShareText(night, sum = nightSummary(night)) {
  const when = new Date().toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
  const lines = [`🌙 ${tx("Noite de xogos")} · ${when}`]
  sum.plays.forEach((p, i) => {
    const bits = [`${i + 1}. ${p.gameName}`]
    if (p.winners.length) bits.push(`🏆 ${p.winners.join(', ')}`)
    if (p.mins) bits.push(fmtNightMins(p.mins))
    lines.push(bits.join(' · '))
  })
  // Xogos marcados a man sen partida gardada
  const withPlay = new Set(sum.plays.map(p => p.gameId))
  const done = new Set(night.done)
  const manual = night.games.filter(g => done.has(g.id) && !withPlay.has(g.id)).map(g => g.name)
  if (manual.length) lines.push(`${tx("Tamén xogamos")}: ${manual.join(', ')}`)
  if (sum.totalMins) lines.push(`⏱️ ${tx("{0} xogando", fmtNightMins(sum.totalMins))}`)
  if (sum.wins.length && sum.wins[0].count > 1) {
    const top = sum.wins.filter(w => w.count === sum.wins[0].count).map(w => w.name)
    lines.push(`👑 ${tx("Quen máis gañou")}: ${top.join(', ')} (${sum.wins[0].count})`)
  }
  lines.push('— Xōgun')
  return lines.join('\n')
}

export default function NightSummary({ night, complete }) {
  const toast = useToast()
  const sum = nightSummary(night)
  if (!sum.doneCount) return null
  const native = canNativeShare()
  const Icon = native ? Share2 : Copy
  const topCount = sum.wins[0]?.count || 0
  const champions = topCount > 1 ? sum.wins.filter(w => w.count === topCount) : []

  async function share() {
    const r = await shareOrCopy(nightShareText(night, sum), { title: tx("Noite de xogos") })
    if (r === 'copied') toast.success(tx("Resumo copiado: pégao no grupo"))
    else if (r === 'failed') toast.error(tx("Non se puido copiar"))
  }

  return (
    <section className={`mt-3 rounded-lg p-3 ${complete ? 'bg-xogun-accent/10 border border-xogun-accent/40' : 'bg-xogun-surface/60'}`}
      aria-label={tx("Resumo da noite")}>
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-display text-sm text-xogun-accent">{complete ? tx("Resumo da noite") : tx("Ata agora")}</h4>
        <button type="button" onClick={share} className="btn-secondary text-xs flex items-center gap-1 px-2.5 py-1.5">
          <Icon size={12} /> {native ? tx("Compartir") : tx("Copiar")}
        </button>
      </div>
      <p className="text-[11px] text-xogun-muted mt-1 flex flex-wrap gap-x-2">
        <span>{sum.doneCount === 1 ? tx("1 xogo") : tx("{0} xogos", sum.doneCount)}</span>
        {sum.plays.length > 0 && <span>· {sum.plays.length === 1 ? tx("1 partida gardada") : tx("{0} partidas gardadas", sum.plays.length)}</span>}
        {sum.totalMins > 0 && <span className="inline-flex items-center gap-1">· <Clock size={10} aria-hidden="true" />{fmtNightMins(sum.totalMins)}</span>}
      </p>
      {champions.length > 0 && (
        <p className="text-sm mt-2">👑 {tx("Quen máis gañou: {0}", champions.map(c => `${c.name} (${c.count})`).join(', '))}</p>
      )}
      {sum.plays.length > 0 && (
        <ul className="mt-2 space-y-1">
          {sum.plays.map((p, i) => (
            <li key={`${p.gameId}-${p.at}`} className="text-xs flex items-baseline gap-1.5 min-w-0">
              <span className="text-xogun-muted w-4 text-right flex-shrink-0">{i + 1}.</span>
              <span className="truncate">{p.gameName}</span>
              <span className="text-xogun-muted flex-shrink-0 inline-flex items-center gap-1">
                {p.winners.length
                  ? <><Trophy size={10} className="text-xogun-accent" aria-hidden="true" />{p.winners.join(', ')}</>
                  : tx("Sen gañador")}
                {p.mins ? ` · ${fmtNightMins(p.mins)}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
      {sum.plays.length === 0 && (
        <p className="text-[11px] text-xogun-muted mt-1">{tx("Garda as partidas co Marcador → «Rematar partida» para ver aquí quen gañou.")}</p>
      )}
    </section>
  )
}
