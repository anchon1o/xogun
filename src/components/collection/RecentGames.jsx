import { useState } from 'react'
import { Clock } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useRecentGames } from '../../lib/recentGames'
import { useToast } from '../../contexts/ToastContext'
import { tx } from '../../i18n'

/**
 * Plan 47.2 · «Vistos hai pouco» (Inicio): as últimas fichas abertas neste móbil,
 * en fila lateral. Tocar unha carga o xogo enteiro e abre a ficha alí mesmo.
 * Con menos de 2 non sae (unha soa non aforra nada).
 */
export default function RecentGames({ onOpen }) {
  const recent = useRecentGames()
  const toast = useToast()
  const [opening, setOpening] = useState(null)

  if (recent.length < 2) return null

  async function open(item) {
    if (opening) return
    setOpening(item.id)
    const { data, error } = await supabase.from('games').select('*').eq('id', item.id).maybeSingle()
    setOpening(null)
    if (error || !data) { toast.error(tx("Non se atopou o xogo")); return }
    onOpen?.(data)
  }

  return (
    <section aria-labelledby="recent-games">
      <h2 id="recent-games" className="text-sm font-medium mb-2 flex items-center gap-2">
        <Clock size={14} className="text-xogun-accent" aria-hidden="true" /> {tx("Vistos hai pouco")}
      </h2>
      <ul className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 snap-x">
        {recent.slice(0, 10).map(g => (
          <li key={g.id} className="flex-shrink-0 w-[84px] snap-start">
            <button type="button" onClick={() => open(g)} aria-busy={opening === g.id}
              className="w-full text-left group">
              <span className="block aspect-square rounded-lg overflow-hidden bg-xogun-surface border border-xogun-border group-hover:border-xogun-accent transition-colors relative">
                {g.image
                  ? <img src={g.image} alt="" className="w-full h-full object-cover" loading="lazy" decoding="async" />
                  : <span className="w-full h-full flex items-center justify-center text-2xl" aria-hidden="true">🎲</span>}
                {opening === g.id && (
                  <span className="absolute inset-0 bg-xogun-bg/60 flex items-center justify-center" aria-hidden="true">
                    <span className="w-5 h-5 rounded-full border-2 border-xogun-border border-t-xogun-accent animate-spin" />
                  </span>
                )}
              </span>
              <span className="block text-[11px] mt-1 truncate">{g.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
