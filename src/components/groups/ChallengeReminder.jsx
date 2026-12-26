import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Target } from 'lucide-react'
import { groupChallenge, daysLeftText, fetchVisibleFinished } from '../../lib/groupChallenge'
import { ChallengeBar } from './GroupChallenge'
import { tx } from '../../i18n'

/**
 * Plan 50.2 · «Retos do mes» no Inicio: o reto deste mes de cada grupo teu (2+ persoas)
 * co progreso e o que falta; os sen conseguir primeiro. Tocar abre a páxina do grupo.
 * Sen grupos non sae.
 */
export default function ChallengeReminder({ groups }) {
  const [matches, setMatches] = useState(null)
  const list = useMemo(() => (groups || []).filter(g => g.members?.length >= 2), [groups])

  useEffect(() => {
    if (!list.length) return
    let cancel = false
    fetchVisibleFinished().then(data => { if (!cancel) setMatches(data) })
    return () => { cancel = true }
  }, [list.length])

  const rows = useMemo(() => {
    if (!matches) return []
    return list.map(g => ({ g, c: groupChallenge(matches, g.members, g.id) }))
      .sort((a, b) => Number(a.c.done) - Number(b.c.done) || (b.c.value / b.c.target) - (a.c.value / a.c.target))
  }, [matches, list])

  if (!rows.length) return null
  const one = rows.length === 1

  return (
    <section className="card p-4 space-y-3" aria-labelledby="home-challenges">
      <h2 id="home-challenges" className="text-sm font-medium flex items-center gap-2">
        <Target size={14} className="text-xogun-accent" aria-hidden="true" />
        {one ? tx("Reto do mes") : tx("Retos do mes")}
        <span className="text-xs text-xogun-muted font-normal">· {daysLeftText(rows[0].c.daysLeft)}</span>
      </h2>
      <ul className="space-y-2.5">
        {rows.map(({ g, c }) => (
          <li key={g.id}>
            <Link to={`/grupos/${g.id}`} className="block -mx-2 px-2 py-1.5 rounded-lg hover:bg-xogun-surface transition-colors space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm min-w-0 truncate">
                  <span aria-hidden="true">{c.done ? '🏅' : c.icon} </span>{c.title}
                </span>
                <span className="text-xs text-xogun-accent whitespace-nowrap">{Math.min(c.value, c.target)}/{c.target}</span>
              </div>
              <ChallengeBar value={c.value} target={c.target} label={tx("{0} de {1}", Math.min(c.value, c.target), c.target)} />
              <p className="text-[11px] text-xogun-muted truncate">
                {g.emoji} {g.name} · <span className={c.done ? 'text-green-400' : ''}>{c.done ? `✓ ${tx("Reto conseguido!")}` : c.left}</span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
