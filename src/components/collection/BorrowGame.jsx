import { useState } from 'react'
import { useToast } from '../../contexts/ToastContext'
import { UserAvatar } from '../../hooks/useAvatars'
import { useLoanRequests, requestLoan, cancelLoanRequest } from '../../hooks/useLoanRequests'
import { tx } from '../../i18n'
import { sharedCopyNote } from './CopyNote'

// Plan 20.1: «Pedirllo prestado» na ficha dun xogo que non tes. Unha fila por persoa que o ten
// como «Teño» (respectando a visibilidade): prestado agora, xa pedido (cancelar), xa o tes
// ou «Pedirllo» cunha mensaxe opcional. Sen a táboa loan_requests non sae.
export default function BorrowGame({ game, owners, userId, myName }) {
  const toast = useToast()
  const { available, requests } = useLoanRequests(userId)
  const [asking, setAsking] = useState(null) // id do dono co formulario aberto
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  if (!available || !owners.length) return null

  const mine = requests.filter(r => r.requester_id === userId && r.game_id === game.id)

  async function send(owner) {
    if (busy) return
    setBusy(true)
    const { error, duplicate } = await requestLoan({
      gameId: game.id, gameName: game.name, ownerId: owner.id,
      requesterId: userId, requesterName: myName, note,
    })
    setBusy(false)
    if (error) return toast.error(duplicate ? tx("Xa llo pediches") : tx("Non se puido mandar a petición"))
    toast.success(tx("Petición mandada a {0}", owner.display_name || tx("Usuario")))
    setAsking(null); setNote('')
  }

  async function cancel(req) {
    const { error } = await cancelLoanRequest(req)
    if (error) toast.error(tx("Non se puido cancelar"))
  }

  return (
    <div>
      <p className="text-[11px] text-xogun-muted mb-1.5">📦 {tx("Pedirllo prestado")}</p>
      <ul className="space-y-1.5">
        {owners.map(o => {
          const p = o.profiles
          const req = mine.find(r => r.owner_id === p.id)
          const name = p.display_name || tx("Usuario")
          return (
            <li key={p.id} className="rounded-xl bg-xogun-surface border border-xogun-border px-2.5 py-1.5">
              <div className="flex items-center gap-2 text-xs">
                <UserAvatar profile={p} size={22} />
                <span className="flex-1 min-w-0 truncate">{name}</span>
                {req?.status === 'accepted' ? (
                  <span className="text-xogun-green">{tx("Préstacho ✓")}</span>
                ) : req?.status === 'pending' ? (
                  <span className="flex items-center gap-2">
                    <span className="text-xogun-accent">{tx("Pedido ✓")}</span>
                    <button type="button" onClick={() => cancel(req)} className="text-xogun-muted hover:text-xogun-red py-1"
                      aria-label={tx("Cancelar a petición a {0}", name)}>{tx("Cancelar")}</button>
                  </span>
                ) : o.loaned_to ? (
                  <span className="text-xogun-muted">{tx("Prestado agora")}</span>
                ) : asking !== p.id ? (
                  <button type="button" onClick={() => { setAsking(p.id); setNote('') }}
                    className="btn-secondary text-xs py-1 px-2.5">{tx("Pedirllo")}</button>
                ) : null}
              </div>
              {sharedCopyNote(o) && (
                <p className="mt-1 text-[11px] text-xogun-accent break-words">🧾 {tx("Ollo: {0}", sharedCopyNote(o))}</p>
              )}
              {asking === p.id && !req && (
                <form className="mt-1.5 flex gap-1.5" onSubmit={e => { e.preventDefault(); send(p) }}>
                  <input className="input flex-1 text-xs py-1.5" maxLength={200} autoFocus enterKeyHint="send"
                    placeholder={tx("Mensaxe (opcional)")} value={note} onChange={e => setNote(e.target.value)}
                    aria-label={tx("Mensaxe para {0}", name)} />
                  <button className="btn-primary text-xs py-1 px-2.5" disabled={busy}>{busy ? tx("Mandando...") : tx("Mandar")}</button>
                  <button type="button" className="btn-ghost text-xs py-1 px-2" onClick={() => setAsking(null)}>{tx("Cancelar")}</button>
                </form>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
