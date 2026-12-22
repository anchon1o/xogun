import { useMemo, useState } from 'react'
import { Swords, Skull, Smile } from 'lucide-react'
import { computeRivals } from '../../lib/rivals'
import { tx } from '../../i18n'

const SHOWN = 6

function Balance({ r }) {
  const decided = r.myWins + r.theirWins + r.draws
  if (!decided) return <span className="text-[11px] text-xogun-muted">{tx("Sen gañadores apuntados")}</span>
  const pct = n => `${(n / decided) * 100}%`
  return (
    <span className="block space-y-0.5">
      <span className="flex h-2 rounded-full overflow-hidden bg-xogun-surface" aria-hidden="true">
        <span className="h-full bg-xogun-accent" style={{ width: pct(r.myWins) }} />
        <span className="h-full bg-xogun-border" style={{ width: pct(r.draws) }} />
        <span className="h-full bg-xogun-red/70" style={{ width: pct(r.theirWins) }} />
      </span>
      <span className="flex justify-between gap-2 text-[11px]">
        <span className="text-xogun-accent">{tx("Ti {0}", r.myWins)}</span>
        {r.draws > 0 && <span className="text-xogun-muted">{r.draws === 1 ? tx("1 empate") : tx("{0} empates", r.draws)}</span>}
        <span className="text-xogun-red truncate">{r.theirWins} {r.name}</span>
      </span>
    </span>
  )
}

/**
 * Plan 26.2 · «Rivais» (Estatísticas): con quen xogas máis e o balance de vitorias con
 * cada persoa nas partidas rematadas que xogastes xuntos. Arriba, quen máis che gaña e a
 * quen máis lle gañas (con 3+ partidas xuntos). Sen partidas con outras persoas non sae.
 */
export default function Rivals({ matches, userId, userName }) {
  const { list, toughest, easiest } = useMemo(() => computeRivals(matches, userId, userName), [matches, userId, userName])
  const [all, setAll] = useState(false)
  if (!list.length) return null
  const shown = all || list.length <= SHOWN + 1 ? list : list.slice(0, SHOWN)

  return (
    <div className="card space-y-3">
      <p className="label flex items-center gap-1.5"><Swords size={11} aria-hidden="true" /> {tx("Rivais")} <span className="text-xogun-muted font-normal">· {tx("con quen xogas máis")}</span></p>

      {(toughest || easiest) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {toughest && (
            <p className="rounded-lg border border-xogun-red/40 bg-xogun-red/10 px-3 py-2 text-xs flex items-center gap-2 min-w-0">
              <Skull size={15} className="text-xogun-red flex-shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-xogun-muted">{tx("Quen máis che gaña")}</span>
                <span className="font-medium truncate block">{toughest.name} · {toughest.theirWins}–{toughest.myWins}</span>
              </span>
            </p>
          )}
          {easiest && (
            <p className="rounded-lg border border-xogun-accent/40 bg-xogun-accent/10 px-3 py-2 text-xs flex items-center gap-2 min-w-0">
              <Smile size={15} className="text-xogun-accent flex-shrink-0" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-xogun-muted">{tx("A quen máis lle gañas")}</span>
                <span className="font-medium truncate block">{easiest.name} · {easiest.myWins}–{easiest.theirWins}</span>
              </span>
            </p>
          )}
        </div>
      )}

      <ul className="space-y-2.5">
        {shown.map(r => (
          <li key={r.key} className="min-w-0"
            aria-label={tx("{0}: {1} partidas xuntos, ti gañaches {2} e {0} {3}", r.name, r.played, r.myWins, r.theirWins)}>
            <span className="flex items-baseline justify-between gap-2" aria-hidden="true">
              <span className="text-sm font-medium truncate">{r.name}</span>
              <span className="text-xogun-muted text-[11px] flex-shrink-0">{r.played === 1 ? tx("1 partida") : tx("{0} partidas", r.played)}</span>
            </span>
            <span aria-hidden="true"><Balance r={r} /></span>
          </li>
        ))}
      </ul>
      {list.length > SHOWN + 1 && (
        <button type="button" onClick={() => setAll(v => !v)} aria-expanded={all} className="text-xs text-xogun-accent py-1 -my-1">
          {all ? tx("Ver menos") : tx("Ver todos ({0})", list.length)}
        </button>
      )}
    </div>
  )
}
