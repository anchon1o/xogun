import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Package, Handshake } from 'lucide-react'
import { useToast } from '../../contexts/ToastContext'
import { UserAvatar } from '../../hooks/useAvatars'
import { useLoanRequests, acceptLoanRequest, declineLoanRequest, cancelLoanRequest } from '../../hooks/useLoanRequests'
import { daysSince, LONG_LOAN_DAYS } from '../../hooks/useLoanHistory'
import { loanAge } from './LoanHistory'
import { scrollBehavior } from '../../lib/motion'
import { tx } from '../../i18n'

// Inicio (Plan 20.1–20.2): peticións de préstamo que che fixeron («Prestar» / «Agora non»),
// as que fixeches ti (cancelar) e «Que me prestaron» (xogos doutras persoas que tes na casa).
// `onOpen(game)` abre a ficha. Sen a táboa loan_requests ou sen nada que amosar, non sae.
export default function LoanRequests({ userId, myName, onOpen }) {
  const toast = useToast()
  const { available, received, sent, borrowed } = useLoanRequests(userId)
  const [busy, setBusy] = useState(null)
  const [params, setParams] = useSearchParams()
  const ref = useRef(null)
  const has = received.length + sent.length + borrowed.length > 0

  // Desde o aviso da campá (/?prestamos=1): baixar ata aquí
  useEffect(() => {
    if (!params.get('prestamos') || !available) return
    if (has) requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }))
    const next = new URLSearchParams(params); next.delete('prestamos')
    setParams(next, { replace: true })
  }, [params, available, has])

  if (!available || !has) return null

  async function run(id, fn, ok) {
    if (busy) return
    setBusy(id)
    const { error } = await fn()
    setBusy(null)
    if (error) toast.error(tx("Non se puido gardar"))
    else if (ok) toast.success(ok)
  }

  const nameOf = p => p?.display_name || tx("Alguén")
  const gameBtn = g => (
    <button type="button" onClick={() => g && onOpen?.(g)} className="font-medium text-left hover:text-xogun-accent">{g?.name || '—'}</button>
  )

  return (
    <section ref={ref} className="card p-4 space-y-3 scroll-mt-20" aria-labelledby="loan-requests-title">
      <h2 id="loan-requests-title" className="text-sm font-medium flex items-center gap-2">
        <Package size={14} className="text-xogun-accent" aria-hidden="true" /> {tx("Préstamos entre nós")}
      </h2>

      {received.length > 0 && (
        <div>
          <p className="text-[11px] text-xogun-muted mb-1.5">
            {received.length === 1 ? tx("1 persoa pídeche un xogo") : tx("{0} peticións para ti", received.length)}
          </p>
          <ul className="space-y-2">
            {received.map(r => (
              <li key={r.id} className="rounded-xl border border-xogun-accent/40 bg-xogun-accent/10 px-3 py-2">
                <div className="flex items-start gap-2 text-sm">
                  <UserAvatar profile={r.requester} size={24} />
                  <p className="flex-1 min-w-0">
                    <b>{nameOf(r.requester)}</b> {tx("pídeche")} {gameBtn(r.games)}
                    <span className="block text-[11px] text-xogun-muted">{loanAge(r.created_at)}</span>
                    {r.note && <span className="block text-xs italic mt-0.5 break-words">«{r.note}»</span>}
                  </p>
                </div>
                <div className="flex gap-2 mt-2 justify-end">
                  <button type="button" className="btn-ghost text-xs py-1.5" disabled={!!busy}
                    onClick={() => run(r.id, () => declineLoanRequest(r, myName), tx("Avisámoslle de que agora non"))}>{tx("Agora non")}</button>
                  <button type="button" className="btn-primary text-xs py-1.5" disabled={!!busy}
                    onClick={() => run(r.id, () => acceptLoanRequest(r, myName), tx("Prestado a {0}", nameOf(r.requester)))}>
                    {busy === r.id ? tx("Gardando...") : tx("Prestar")}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {borrowed.length > 0 && (
        <div>
          <p className="text-[11px] text-xogun-muted mb-1.5 flex items-center gap-1">
            <Handshake size={12} aria-hidden="true" /> {tx("Que me prestaron")}
          </p>
          <ul className="space-y-0.5">
            {borrowed.map(r => {
              const since = r.answered_at || r.created_at
              const late = daysSince(since) > LONG_LOAN_DAYS
              return (
                <li key={r.id} className="text-sm flex justify-between items-baseline gap-2 py-1">
                  <span className="truncate">{gameBtn(r.games)}</span>
                  <span className="text-xs whitespace-nowrap text-right">
                    <span className="text-xogun-muted">{tx("de {0}", nameOf(r.owner))}</span>
                    <span className={late ? 'text-xogun-red' : 'text-xogun-muted'}> · {loanAge(since)}</span>
                  </span>
                </li>
              )
            })}
          </ul>
          {borrowed.some(r => daysSince(r.answered_at || r.created_at) > LONG_LOAN_DAYS) && (
            <p className="text-[11px] text-xogun-red mt-1">{tx("Algún leva máis dun mes na túa casa. Quizais toque devolvelo.")}</p>
          )}
        </div>
      )}

      {sent.length > 0 && (
        <div>
          <p className="text-[11px] text-xogun-muted mb-1.5">{tx("Pediches (agardando resposta)")}</p>
          <ul className="space-y-0.5">
            {sent.map(r => (
              <li key={r.id} className="text-sm flex items-center justify-between gap-2">
                <span className="min-w-0 truncate">{gameBtn(r.games)} <span className="text-xs text-xogun-muted">· {nameOf(r.owner)}</span></span>
                <button type="button" className="text-xs text-xogun-muted hover:text-xogun-red py-1.5 px-1" disabled={!!busy}
                  onClick={() => run(r.id, () => cancelLoanRequest(r))}
                  aria-label={tx("Cancelar a petición a {0}", nameOf(r.owner))}>{tx("Cancelar")}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
