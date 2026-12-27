import { useEffect, useMemo, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { CalendarCheck, Sparkles } from 'lucide-react'
import { useToast } from '../../contexts/ToastContext'
import { displayName } from '../../hooks/useGroups'
import {
  nextDays, fetchAvailability, setAvailability, summarizeDays, bestDays, respondedIds,
  weekdayShort, dayNumber, dayLong, AVAILABILITY_EVENT, proposeDayLink,
} from '../../lib/availability'
import { tx } from '../../i18n'
import { scrollBehavior } from '../../lib/motion'

const NEXT = { none: 'yes', yes: 'maybe', maybe: null }

/**
 * Plan 55.1 · «Cando quedamos?» na páxina do grupo: as próximas dúas semanas; cada persoa
 * toca os días que pode (1 toque = podo, 2 = quizais, 3 = quitar). Cada día amosa cantos
 * poden e, abaixo, os mellores días con quen pode. Táboa group_availability (sql/cousas-30);
 * sen ela non sae. Grupos dunha persoa: non sae.
 */
export default function GroupAvailability({ group, userId, focus = false }) {
  const toast = useToast()
  const days = useMemo(() => nextDays(), [])
  const [state, setState] = useState({ loading: true, available: false, rows: [] })
  const [busyDay, setBusyDay] = useState(null)

  const load = useCallback(async () => {
    const res = await fetchAvailability(group.id, days)
    setState({ loading: false, ...res })
  }, [group.id, days])

  useEffect(() => {
    load()
    const onChange = e => { if (!e.detail || e.detail === group.id) load() }
    window.addEventListener(AVAILABILITY_EVENT, onChange)
    return () => window.removeEventListener(AVAILABILITY_EVENT, onChange)
  }, [load, group.id])

  // Plan 56.2: desde o aviso do Inicio (?cando=1) baixar ata aquí
  const ready = !state.loading && state.available
  useEffect(() => {
    if (!focus || !ready) return
    const t = setTimeout(() => document.getElementById('cando-quedamos')?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }), 150)
    return () => clearTimeout(t)
  }, [focus, ready])

  const memberIds = useMemo(() => group.members.map(m => m.id), [group.members])
  const summary = useMemo(() => summarizeDays(state.rows, days, memberIds), [state.rows, days, memberIds])
  const best = useMemo(() => bestDays(summary), [summary])
  const responded = useMemo(() => respondedIds(state.rows).filter(id => memberIds.includes(id)), [state.rows, memberIds])
  const nameOf = id => (id === userId ? tx("ti") : displayName(group.members.find(m => m.id === id)))
  const names = ids => ids.map(nameOf).join(', ')

  if (state.loading || !state.available || group.members.length < 2) return null

  const mine = day => {
    const r = state.rows.find(x => x.day === day && x.user_id === userId)
    return r ? r.status : 'none'
  }

  async function toggle(day) {
    if (busyDay) return
    const status = NEXT[mine(day)]
    setBusyDay(day)
    // Cambio optimista
    setState(s => ({
      ...s,
      rows: [...s.rows.filter(r => !(r.day === day && r.user_id === userId)), ...(status ? [{ day, user_id: userId, status }] : [])],
    }))
    const { error } = await setAvailability(group.id, userId, day, status)
    setBusyDay(null)
    if (error) { toast.error(tx("Non se puido gardar")); load() }
  }

  const statusLabel = s => (s === 'yes' ? tx("podes") : s === 'maybe' ? tx("quizais") : tx("sen dicir"))

  return (
    <section id="cando-quedamos" className="space-y-2 scroll-mt-20" aria-labelledby="group-availability">
      <h2 id="group-availability" className="font-display text-lg text-xogun-accent flex items-center gap-2">
        <CalendarCheck size={16} aria-hidden="true" /> {tx("Cando quedamos?")}
      </h2>
      <div className="card space-y-3 py-3">
        <p className="text-xs text-xogun-muted">
          {tx("Toca os días que podes xogar: un toque = podo, dous = quizais, tres = quitar.")}
        </p>
        <div className="grid grid-cols-7 gap-1.5">
          {summary.map(s => {
            const m = mine(s.day)
            const total = s.yes.length
            const isBest = best[0]?.day === s.day
            return (
              <button key={s.day} type="button" onClick={() => toggle(s.day)} disabled={busyDay === s.day}
                aria-label={`${dayLong(s.day)}: ${statusLabel(m)}. ${total === 1 ? tx("1 persoa pode") : tx("{0} persoas poden", total)}`}
                aria-pressed={m !== 'none'}
                className={`relative rounded-lg border py-1.5 flex flex-col items-center leading-tight min-h-[56px] transition-colors
                  ${m === 'yes' ? 'border-xogun-accent bg-xogun-accent/20' : m === 'maybe' ? 'border-xogun-accent/50 border-dashed bg-xogun-accent/5' : 'border-xogun-border'}
                  ${isBest ? 'ring-1 ring-green-500/70' : ''}`}>
                <span className="text-[10px] uppercase text-xogun-muted">{weekdayShort(s.day)}</span>
                <span className="font-display text-base">{dayNumber(s.day)}</span>
                <span className={`text-[10px] ${total ? 'text-xogun-accent' : 'text-xogun-muted/60'}`} aria-hidden="true">
                  {total ? `${total}✓` : '·'}{s.maybe.length ? ` ${s.maybe.length}?` : ''}
                </span>
              </button>
            )
          })}
        </div>
        <p className="text-xs text-xogun-muted">
          {tx("Responderon {0} de {1}", responded.length, group.members.length)}
          {responded.length < group.members.length && responded.length > 0 && (
            <> · {tx("faltan: {0}", group.members.filter(m => !responded.includes(m.id)).map(m => nameOf(m.id)).join(', '))}</>
          )}
        </p>

        {best.length > 0 ? (
          <div className="space-y-1.5">
            <p className="label mb-0">{tx("Os mellores días")}</p>
            {best.map((s, i) => (
              <div key={s.day}
                className={`rounded-lg border px-3 py-2 text-sm ${i === 0 ? 'border-green-500/50 bg-green-500/5' : 'border-xogun-border'}`}>
                <span className="font-medium first-letter:uppercase inline-block">{dayLong(s.day)}</span>
                <span className="text-xogun-accent"> · {s.yes.length === group.members.length ? tx("podedes todos") : tx("poden {0}", s.yes.length)}</span>
                <span className="block text-xs text-xogun-muted">
                  {names(s.yes)}{s.maybe.length ? ` · ${tx("quizais")}: ${names(s.maybe)}` : ''}
                </span>
                {/* Plan 56.1: escoller xogos para ese día coa xente que pode (e quen propón) */}
                <Link to={proposeDayLink(group.id, s.day, s.yes.includes(userId) ? s.yes : [userId, ...s.yes])}
                  className="mt-1.5 inline-flex items-center gap-1 text-xs text-xogun-accent py-1 hover:underline underline-offset-2">
                  <Sparkles size={12} aria-hidden="true" /> {tx("Propoñer este día")}
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-xogun-muted">{tx("Aínda non hai ningún día no que poidan 2 persoas.")}</p>
        )}

        <p className="text-[11px] text-xogun-muted">
          {tx("«Propoñer este día» abre «Que xogamos?» coa xente que pode; ao mandar a proposta o día xa vai posto.")}
        </p>
      </div>
    </section>
  )
}
