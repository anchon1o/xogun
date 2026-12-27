import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, X } from 'lucide-react'
import { displayName } from '../../hooks/useGroups'
import {
  fetchPendingAvailability, hiddenAvailabilityHints, hideAvailabilityHint, dayLong, AVAILABILITY_EVENT,
} from '../../lib/availability'
import { tx } from '../../i18n'

/**
 * Plan 56.2 · «Marca cando podes» no Inicio: os teus grupos (2+ persoas) nos que alguén xa
 * marcou días en «Cando quedamos?» (próximas dúas semanas) e ti aínda non. Tocar abre o grupo
 * en «Cando quedamos?» (?cando=1). A X agócha ese grupo 3 días neste móbil. Sen a táboa
 * group_availability ou sen nada pendente, non sae.
 */
export default function AvailabilityReminder({ groups, userId }) {
  const [rows, setRows] = useState([])
  const [hidden, setHidden] = useState(() => hiddenAvailabilityHints())
  const key = (groups || []).map(g => `${g.id}:${g.members?.length || 0}`).join(',')

  const load = useCallback(async () => {
    setRows(await fetchPendingAvailability(groups, userId))
  }, [key, userId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let alive = true
    fetchPendingAvailability(groups, userId).then(r => { if (alive) setRows(r) })
    window.addEventListener(AVAILABILITY_EVENT, load)
    return () => { alive = false; window.removeEventListener(AVAILABILITY_EVENT, load) }
  }, [load]) // eslint-disable-line react-hooks/exhaustive-deps

  const list = rows.filter(r => !hidden.has(r.group.id))
  if (!list.length) return null

  const hide = id => { hideAvailabilityHint(id); setHidden(hiddenAvailabilityHints()) }
  const nameOf = (g, id) => displayName(g.members.find(m => m.id === id))

  return (
    <section className="card p-4 space-y-2.5" aria-labelledby="home-availability">
      <h2 id="home-availability" className="text-sm font-medium flex items-center gap-2">
        <CalendarCheck size={14} className="text-xogun-accent" aria-hidden="true" /> {tx("Marca cando podes")}
      </h2>
      <ul className="space-y-2">
        {list.map(({ group: g, responded, best }) => {
          const who = responded.length <= 2
            ? responded.map(id => nameOf(g, id)).join(tx(" e "))
            : tx("{0} e {1} máis", nameOf(g, responded[0]), responded.length - 1)
          return (
            <li key={g.id} className="flex items-start gap-2 rounded-lg border border-xogun-border px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm truncate">{g.emoji} {g.name}</p>
                <p className="text-xs text-xogun-muted">
                  {responded.length === 1 ? tx("{0} xa marcou os días que pode", who) : tx("{0} xa marcaron os días que poden", who)}
                  {best && <> · {tx("de momento")} <span className="first-letter:uppercase inline-block text-xogun-accent">{dayLong(best.day)}</span></>}
                </p>
                <Link to={`/grupos/${g.id}?cando=1`} className="inline-block mt-1 text-xs text-xogun-accent py-1 hover:underline underline-offset-2">
                  {tx("Marcar os meus días")} →
                </Link>
              </div>
              <button type="button" onClick={() => hide(g.id)} className="btn-ghost p-1.5 -m-1 flex-shrink-0"
                aria-label={tx("Agora non: {0}", g.name)}>
                <X size={14} />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
