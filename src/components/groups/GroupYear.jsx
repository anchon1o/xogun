import { useEffect, useMemo, useState } from 'react'
import { CalendarHeart, Share2, Copy } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { groupMatchesOf, groupYears, groupYearSummary, fmtHours } from '../../lib/yearInGames'
import { shareOrCopy, canNativeShare } from '../../lib/share'
import { useToast } from '../../contexts/ToastContext'
import { tx } from '../../i18n'

const DONE_MS = 6 * 3600 * 1000 // igual ca o historial: a quedada conta 6 h despois da hora
const plural = (n, one, many) => (n === 1 ? tx(one) : tx(many, n))

function shareText(groupName, s, meetups) {
  const lines = [`🎲 ${tx("O {0} de «{1}»", s.year, groupName)}`]
  const bits = []
  if (meetups) bits.push(plural(meetups, "1 quedada", "{0} quedadas"))
  bits.push(plural(s.plays, "1 partida", "{0} partidas"))
  if (s.totalMins) bits.push(`⏱️ ${fmtHours(s.totalMins)}`)
  lines.push(bits.join(' · '))
  if (s.champion) lines.push(`👑 ${tx("Campión do ano")}: ${s.champion.name} (${plural(s.champion.count, "1 vitoria", "{0} vitorias")})`)
  if (s.gameOfYear) lines.push(`🥇 ${tx("Xogo do ano")}: ${s.gameOfYear.name} (${s.gameOfYear.count})`)
  if (s.debuts.length) lines.push(`✨ ${plural(s.debuts.length, "1 xogo estreado", "{0} xogos estreados")}`)
  if (s.regular) lines.push(`🙋 ${tx("Sempre na mesa")}: ${s.regular.name}`)
  lines.push('— Xōgun')
  return lines.join('\n')
}

/**
 * Plan 49.2 · «O ano do grupo» (páxina do grupo): quedadas pechadas que xa pasaron,
 * partidas rematadas con 2+ membros (as que podes ver), tempo, campión, xogo do ano,
 * xogos estreados e quen máis xogou, con «Compartir». Selector de ano se hai varios.
 * Sen partidas do grupo non sae.
 */
export default function GroupYear({ group }) {
  const toast = useToast()
  const [matches, setMatches] = useState(null)
  const [sessions, setSessions] = useState([])
  const [picked, setPicked] = useState(null)

  useEffect(() => {
    let cancel = false
    supabase.from('matches')
      .select('id, status, game_id, game_name, duration_mins, finished_at, started_at, created_at, games(name), match_players(user_id, guest_name, winner, profiles(display_name))')
      .eq('status', 'finished')
      .order('created_at', { ascending: false }).limit(1000)
      .then(({ data, error }) => { if (!cancel) setMatches(error ? [] : data || []) })
    ;(async () => {
      const { data: props, error } = await supabase.from('group_proposals')
        .select('match_id').eq('group_id', group.id).not('match_id', 'is', null).limit(300)
      if (error || !props?.length) return
      const { data } = await supabase.from('matches').select('id, planned_at').in('id', props.map(p => p.match_id))
      if (!cancel) setSessions((data || []).filter(s => s.planned_at && new Date(s.planned_at).getTime() + DONE_MS <= Date.now()))
    })()
    return () => { cancel = true }
  }, [group.id])

  const list = useMemo(() => groupMatchesOf(matches, group.members), [matches, group.members])
  const { years, defaultYear } = useMemo(() => groupYears(list), [list])
  const year = picked && years.includes(picked) ? picked : defaultYear
  const s = useMemo(() => groupYearSummary(list, year), [list, year])
  const meetups = sessions.filter(x => new Date(x.planned_at).getFullYear() === year).length

  if (!matches || !s.plays) return null
  const native = canNativeShare()
  const Icon = native ? Share2 : Copy

  async function share() {
    const r = await shareOrCopy(shareText(group.name, s, meetups), { title: tx("O {0} de «{1}»", s.year, group.name) })
    if (r === 'copied') toast.success(tx("Resumo copiado: pégao no grupo"))
    else if (r === 'failed') toast.error(tx("Non se puido copiar"))
  }

  const tiles = [
    meetups > 0 && { v: meetups, l: meetups === 1 ? tx("quedada") : tx("quedadas") },
    { v: s.plays, l: s.plays === 1 ? tx("partida") : tx("partidas") },
    s.totalMins > 0 && { v: fmtHours(s.totalMins), l: tx("xogando") },
    { v: s.distinct, l: s.distinct === 1 ? tx("xogo distinto") : tx("xogos distintos") },
  ].filter(Boolean)

  return (
    <section className="space-y-2" aria-labelledby="group-year">
      <div className="flex items-center justify-between gap-2">
        <h2 id="group-year" className="font-display text-lg text-xogun-accent flex items-center gap-2 min-w-0">
          <CalendarHeart size={16} aria-hidden="true" className="flex-shrink-0" />
          <span className="truncate">{tx("O ano do grupo")}</span>
        </h2>
        <button type="button" onClick={share} className="btn-secondary text-xs flex items-center gap-1 px-2.5 py-1.5 flex-shrink-0">
          <Icon size={12} aria-hidden="true" /> {native ? tx("Compartir") : tx("Copiar")}
        </button>
      </div>
      <div className="card space-y-3 py-3">
        {years.length > 1 ? (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={tx("Ano")}>
            {years.map(y => (
              <button key={y} type="button" onClick={() => setPicked(y)} aria-pressed={y === year}
                className={`text-xs px-3 py-1.5 rounded-full border ${y === year ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-accent' : 'border-xogun-border text-xogun-muted'}`}>
                {y}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-xs text-xogun-muted">{s.year}</p>
        )}
        <div className={`grid gap-2 ${tiles.length === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-3'}`}>
          {tiles.map(t => (
            <div key={t.l} className="rounded-lg bg-xogun-surface/60 px-2 py-2 text-center min-w-0">
              <div className="font-display text-2xl text-xogun-accent leading-tight truncate">{t.v}</div>
              <div className="text-[11px] text-xogun-muted leading-tight">{t.l}</div>
            </div>
          ))}
        </div>
        <ul className="space-y-1 text-sm">
          {s.champion && (
            <li className="flex items-baseline gap-1.5 min-w-0">
              <span aria-hidden="true" className="w-5 text-center flex-shrink-0">👑</span>
              <span className="text-xogun-muted flex-shrink-0">{tx("Campión do ano:")}</span>
              <span className="truncate"><span className="text-xogun-accent font-medium">{s.champion.name}</span> · {plural(s.champion.count, "1 vitoria", "{0} vitorias")}</span>
            </li>
          )}
          {!s.champion && s.podium.length > 0 && (
            <li className="flex items-baseline gap-1.5 min-w-0">
              <span aria-hidden="true" className="w-5 text-center flex-shrink-0">🏆</span>
              <span className="text-xogun-muted flex-shrink-0">{tx("Vitorias:")}</span>
              <span className="truncate">{s.podium.map(w => `${w.name} (${w.count})`).join(', ')}</span>
            </li>
          )}
          {s.gameOfYear && (
            <li className="flex items-baseline gap-1.5 min-w-0">
              <span aria-hidden="true" className="w-5 text-center flex-shrink-0">🥇</span>
              <span className="text-xogun-muted flex-shrink-0">{tx("Xogo do ano:")}</span>
              <span className="truncate">{s.gameOfYear.name} · {plural(s.gameOfYear.count, "1 partida", "{0} partidas")}</span>
            </li>
          )}
          {s.regular && (
            <li className="flex items-baseline gap-1.5 min-w-0">
              <span aria-hidden="true" className="w-5 text-center flex-shrink-0">🙋</span>
              <span className="text-xogun-muted flex-shrink-0">{tx("Sempre na mesa:")}</span>
              <span className="truncate">{s.regular.name} · {plural(s.regular.count, "1 partida", "{0} partidas")}</span>
            </li>
          )}
          {s.debuts.length > 0 && (
            <li className="flex items-baseline gap-1.5 min-w-0">
              <span aria-hidden="true" className="w-5 text-center flex-shrink-0">✨</span>
              <span className="text-xogun-muted flex-shrink-0">{tx("Estreados:")}</span>
              <span className="truncate">{s.debuts.map(g => g.name).join(', ')}</span>
            </li>
          )}
        </ul>
        <p className="text-[11px] text-xogun-muted">{tx("Partidas rematadas con 2 ou máis persoas do grupo que podes ver.")}</p>
      </div>
    </section>
  )
}
