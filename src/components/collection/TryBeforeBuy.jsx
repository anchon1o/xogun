import { useState } from 'react'
import { useToast } from '../../contexts/ToastContext'
import { useMyPlayWishes } from '../../hooks/usePlayWishes'
import { scrollBehavior } from '../../lib/motion'
import { tx } from '../../i18n'

// Plan 24.2: na ficha dun xogo que tes en «Quero ter» e que xa ten alguén (amizade ou grupo):
// «Próbao antes de mercalo» con quen o ten, poñelo na túa lista «Quero xogar» (así «Que xogamos?»
// o pon primeiro cando vai quen o ten) e baixar a «Pedirllo prestado».
export default function TryBeforeBuy({ game, userId, ownerNames, canBorrow }) {
  const toast = useToast()
  const { wishedIds, available, toggle } = useMyPlayWishes(userId)
  const [busy, setBusy] = useState(false)
  if (!ownerNames.length) return null
  const wished = wishedIds.has(game.id)
  const names = ownerNames.slice(0, 3).join(', ') + (ownerNames.length > 3 ? ` +${ownerNames.length - 3}` : '')

  async function wish() {
    setBusy(true)
    const { error } = await toggle(game.id)
    setBusy(false)
    if (error) toast.error(tx("Non se puido gardar"))
    else toast.success(tx("Na túa lista «Quero xogar»: «Que xogamos?» porao primeiro"))
  }

  function goBorrow() {
    const el = document.getElementById('borrow-game')
    if (!el) return
    el.scrollIntoView({ behavior: scrollBehavior(), block: 'center' })
    el.querySelector('button')?.focus({ preventScroll: true })
  }

  return (
    <div className="rounded-xl border border-xogun-accent/30 bg-xogun-accent/10 px-3 py-2.5 space-y-2">
      <p className="text-sm font-medium">🧪 {tx("Próbao antes de mercalo")}</p>
      <p className="text-xs text-xogun-muted">{ownerNames.length > 1 ? tx("{0} xa o teñen.", names) : tx("{0} xa o ten.", names)}</p>
      <div className="flex flex-wrap gap-2">
        {available && (
          wished
            ? <span className="text-xs text-xogun-accent py-1.5">🎯 {tx("Na túa lista «Quero xogar» ✓")}</span>
            : <button type="button" onClick={wish} disabled={busy} className="btn-secondary text-xs min-h-[36px] disabled:opacity-60">
                🎯 {tx("Xogalo na próxima quedada")}
              </button>
        )}
        {canBorrow && (
          <button type="button" onClick={goBorrow} className="btn-ghost text-xs min-h-[36px]">📦 {tx("Pedirllo prestado")}</button>
        )}
      </div>
    </div>
  )
}
