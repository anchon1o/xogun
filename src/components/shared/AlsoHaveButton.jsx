import { useState } from 'react'
import { Plus, Loader2 } from 'lucide-react'
import { tx } from '../../i18n'

// «Eu tamén o teño» cun toque (Plan 1.4): para tarxetas doutras coleccións e da ludoteca do grupo.
// Vai fóra do botón da tarxeta (non se poden aniñar botóns): o pai debe ser `relative`.
// Se o xogo xa está na miña colección como «Quero» ou «Favorito», pásao a «Teño».
export default function AlsoHaveButton({ game, entry, addToCollection, visibility, toast, className = '' }) {
  const [busy, setBusy] = useState(false)
  if (entry?.status === 'owned') return null

  async function add(e) {
    e.stopPropagation()
    setBusy(true)
    const { error } = await addToCollection(game.id, 'owned', entry?.visibility || visibility)
    setBusy(false)
    if (error) toast.error(tx("Non se puido gardar"))
    else toast.success(tx("{0} engadido á túa colección", game.name))
  }

  return (
    <button onClick={add} disabled={busy} aria-label={tx("Eu tamén teño {0}", game.name)} title={tx("Eu tamén o teño")}
      className={`absolute z-10 h-8 pl-1.5 pr-2 rounded-full bg-black/75 text-white text-[11px] flex items-center gap-1 border border-white/20 active:scale-95 transition-transform ${className}`}>
      {busy ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />} {tx("Teño")}
    </button>
  )
}
