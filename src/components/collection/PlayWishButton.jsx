import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useToast } from '../../contexts/ToastContext'
import { useMyPlayWishes } from '../../hooks/usePlayWishes'
import { tx } from '../../i18n'

// Botón «Quero xogalo» na ficha (Plan 10.1) e quen máis o quere xogar (amizades e grupo).
export default function PlayWishButton({ game, userId }) {
  const toast = useToast()
  const { wishedIds, available, toggle } = useMyPlayWishes(userId)
  const [others, setOthers] = useState([])
  const [busy, setBusy] = useState(false)
  const wished = wishedIds.has(game.id)

  useEffect(() => {
    if (!available) return
    let alive = true
    supabase.from('play_wishes').select('user_id, profiles(display_name)').eq('game_id', game.id).neq('user_id', userId)
      .then(({ data, error }) => {
        if (alive && !error) setOthers((data || []).map(r => r.profiles?.display_name).filter(Boolean))
      })
    return () => { alive = false }
  }, [available, game.id, userId])

  if (!available) return null

  async function onClick() {
    setBusy(true)
    const { error, wished: now } = await toggle(game.id)
    setBusy(false)
    if (error) toast.error(tx("Non se puido gardar"))
    else if (now) toast.success(tx("Na túa lista «Quero xogar»: «Que xogamos?» porao primeiro"))
  }

  return (
    <div className="space-y-1">
      <button onClick={onClick} disabled={busy} aria-pressed={wished}
        className={`w-full rounded-xl border px-3 py-2 text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 ${wished ? 'border-xogun-accent bg-xogun-accent/15 text-xogun-text' : 'border-xogun-border text-xogun-muted hover:text-xogun-text hover:border-xogun-accent/50'}`}>
        <span aria-hidden="true">🎯</span>
        {wished ? tx("Queres xogalo ✓") : tx("Quero xogalo")}
      </button>
      {others.length > 0 && (
        <p className="text-[11px] text-xogun-muted text-center">
          {tx("Tamén queren xogalo:")} {others.slice(0, 4).join(', ')}{others.length > 4 ? ` +${others.length - 4}` : ''}
        </p>
      )}
    </div>
  )
}
