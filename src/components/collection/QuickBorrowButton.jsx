import { useState } from 'react'
import { X } from 'lucide-react'
import BorrowGame from './BorrowGame'
import useEscapeKey from '../../hooks/useEscapeKey'
import { tx } from '../../i18n'

// Plan 21.1: botón «Pedir» nas tarxetas da ludoteca do grupo e da colección doutra persoa.
// Abre unha xanela pequena coa mesma lista ca a ficha (BorrowGame): quen o ten, «Pedirllo»
// cunha mensaxe opcional, «Pedido ✓ · Cancelar». O pai debe ser `relative`.
// `owners` = [{ profiles, loaned_to }] (só outras persoas); `loan` = useLoanRequests(userId) da páxina.
export default function QuickBorrowButton({ game, owners, loan, userId, myName, className = '' }) {
  const [open, setOpen] = useState(false)
  if (!loan?.available || !owners?.length) return null

  const asked = loan.requests.some(r => r.requester_id === userId && r.game_id === game.id
    && owners.some(o => o.profiles?.id === r.owner_id))
  // Se todos o teñen prestado e aínda non o pediches, non hai a quen pedirllo agora
  if (!asked && owners.every(o => o.loaned_to)) return null

  return (
    <>
      <button type="button" onClick={e => { e.stopPropagation(); setOpen(true) }}
        aria-label={asked ? tx("Xa pediches {0} · ver a petición", game.name) : tx("Pedir prestado {0}", game.name)}
        title={asked ? tx("Pedido") : tx("Pedir prestado")}
        className={`absolute z-10 h-8 px-2 rounded-full text-[11px] flex items-center gap-1 border active:scale-95 transition-transform ${
          asked ? 'bg-xogun-accent text-xogun-bg border-xogun-accent' : 'bg-black/75 text-white border-white/20'} ${className}`}>
        <span aria-hidden="true">📦</span> {asked ? tx("Pedido ✓") : tx("Pedir")}
      </button>
      {open && <BorrowModal game={game} owners={owners} userId={userId} myName={myName} onClose={() => setOpen(false)} />}
    </>
  )
}

function BorrowModal({ game, owners, userId, myName, onClose }) {
  useEscapeKey(onClose)
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal max-w-sm max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}
        role="dialog" aria-modal="true" aria-label={tx("Pedir prestado {0}", game.name)}>
        <div className="modal-header">
          <h3 className="font-display text-sm text-xogun-accent truncate">{game.name}</h3>
          <button onClick={onClose} aria-label={tx("Pechar")} className="p-1.5 -m-1.5"><X size={18} className="text-xogun-muted" /></button>
        </div>
        <div className="p-4 space-y-2">
          <BorrowGame game={game} owners={owners} userId={userId} myName={myName} />
          <p className="text-[11px] text-xogun-muted">{tx("Quen o ten recibe un aviso e respóndeche desde o seu Inicio.")}</p>
        </div>
      </div>
    </div>
  )
}
