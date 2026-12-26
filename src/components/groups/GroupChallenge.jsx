import { useEffect, useMemo, useState } from 'react'
import { Target } from 'lucide-react'
import { groupChallenge, challengeHint, daysLeftText, fetchVisibleFinished } from '../../lib/groupChallenge'
import { tx } from '../../i18n'

const MAX_ITEMS = 6

// Barra de progreso común (tamén no Inicio)
export function ChallengeBar({ value, target, label }) {
  const pct = Math.min(100, Math.round((value / target) * 100))
  return (
    <div className="h-2 rounded-full bg-xogun-surface overflow-hidden" role="progressbar"
      aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(value, target)} aria-label={label}>
      <div className={`h-full rounded-full ${value >= target ? 'bg-green-500' : 'bg-xogun-accent'}`} style={{ width: `${pct}%` }} />
    </div>
  )
}

/**
 * Plan 50.1 · «Reto do mes» na páxina do grupo: un reto escollido cada mes (sen táboas,
 * src/lib/groupChallenge.js) co progreso desde as partidas rematadas con 2+ membros
 * que podes ver, o que conta (xogos, persoas) e o resultado do mes pasado.
 * Grupos dunha soa persoa: non sae.
 */
export default function GroupChallenge({ group }) {
  const [matches, setMatches] = useState(null)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    let cancel = false
    fetchVisibleFinished().then(data => { if (!cancel) setMatches(data) })
    return () => { cancel = true }
  }, [group.id])

  const c = useMemo(() => (matches ? groupChallenge(matches, group.members, group.id) : null), [matches, group.members, group.id])
  const prev = useMemo(() => (matches ? groupChallenge(matches, group.members, group.id, new Date(), -1) : null), [matches, group.members, group.id])

  if (!c || group.members.length < 2) return null
  const items = showAll ? c.items : c.items.slice(0, MAX_ITEMS)
  const hadPrev = prev && prev.value > 0

  return (
    <section className="space-y-2" aria-labelledby="group-challenge">
      <h2 id="group-challenge" className="font-display text-lg text-xogun-accent flex items-center gap-2">
        <Target size={16} aria-hidden="true" /> {tx("Reto do mes")}
      </h2>
      <div className={`card space-y-2.5 py-3 ${c.done ? 'border-green-500/50' : ''}`}>
        <div className="flex items-start gap-3">
          <span className="text-2xl leading-none mt-0.5" aria-hidden="true">{c.done ? '🏅' : c.icon}</span>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-xogun-muted first-letter:uppercase">{c.month} · {daysLeftText(c.daysLeft)}</p>
            <p className="font-medium leading-snug">{c.title}</p>
          </div>
          <p className="font-display text-xl text-xogun-accent whitespace-nowrap" aria-hidden="true">{Math.min(c.value, c.target)}/{c.target}</p>
        </div>
        <ChallengeBar value={c.value} target={c.target} label={tx("{0} de {1}", Math.min(c.value, c.target), c.target)} />
        <p className={`text-sm ${c.done ? 'text-green-400' : 'text-xogun-text'}`}>
          {c.done ? `✓ ${tx("Reto conseguido!")}${c.value > c.target ? ` (${c.value})` : ''}` : c.left}
        </p>
        {items.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {items.map((it, i) => (
              <span key={i} className="text-[11px] px-2 py-0.5 rounded-full bg-xogun-surface text-xogun-muted max-w-full truncate">{it}</span>
            ))}
            {c.items.length > MAX_ITEMS && (
              <button type="button" onClick={() => setShowAll(v => !v)} className="text-[11px] text-xogun-accent px-1 py-0.5">
                {showAll ? tx("Ver menos") : tx("e {0} máis", c.items.length - MAX_ITEMS)}
              </button>
            )}
          </div>
        )}
        {!c.done && <p className="text-[11px] text-xogun-muted">{challengeHint(c.type)}</p>}
        {hadPrev && (
          <p className="text-[11px] text-xogun-muted border-t border-xogun-border pt-2">
            <span className="first-letter:uppercase inline-block">{prev.month}</span>: {prev.title} · {prev.done
              ? <span className="text-green-400">{tx("conseguido")} ✓</span>
              : <span>{tx("{0} de {1}", Math.min(prev.value, prev.target), prev.target)}</span>}
          </p>
        )}
      </div>
    </section>
  )
}
