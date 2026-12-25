import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, ChevronRight } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { GAME_LIST_COLUMNS } from '../../hooks/useGames'
import { tx, locale } from '../../i18n'
import { fetchUpcomingSessionGames } from '../../lib/upcomingSessions'
import { fetchGuideIds, hasVideo, editGuidePath } from '../../lib/missingGuides'

/**
 * Plan 40.1 · No Inicio, os xogos das próximas quedadas (as mesmas ca «Dúbidas antes da
 * quedada») que non teñen explicación «Como se xoga» nin vídeo. «Escribila» abre o
 * formulario da ficha na sección «Como se xoga» (`/catalogo?editar=<id>`); se quen o
 * escribe non é admin, vai como suxestión. Sen nada que avisar, non sae.
 */
const AHEAD_DAYS = 21
const SHOWN = 4

function fmtWhen(iso) {
  return new Date(iso).toLocaleString(locale, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function MissingGuidesReminder({ userId, isAdmin }) {
  const navigate = useNavigate()
  const [items, setItems] = useState([]) // [{ game, session }]
  const [all, setAll] = useState(false)

  useEffect(() => {
    if (!userId) return
    let alive = true
    ;(async () => {
      try {
        const sessionOf = await fetchUpcomingSessionGames(userId, AHEAD_DAYS)
        const gameIds = Object.keys(sessionOf)
        if (!gameIds.length) { if (alive) setItems([]); return }
        const [withGuide, { data: games, error }] = await Promise.all([
          fetchGuideIds(gameIds),
          supabase.from('games').select(GAME_LIST_COLUMNS).in('id', gameIds),
        ])
        if (!alive) return
        if (!withGuide || error) { setItems([]); return }
        setItems((games || [])
          .filter(g => !withGuide.has(g.id) && !hasVideo(g))
          .map(g => ({ game: g, session: sessionOf[g.id] }))
          .sort((a, b) => a.session.planned_at.localeCompare(b.session.planned_at) || a.game.name.localeCompare(b.game.name)))
      } catch {
        if (alive) setItems([])
      }
    })()
    return () => { alive = false }
  }, [userId])

  if (!items.length) return null
  const shown = all || items.length <= SHOWN + 1 ? items : items.slice(0, SHOWN)

  return (
    <section className="card p-4" aria-labelledby="missing-guides-title">
      <h2 id="missing-guides-title" className="text-sm font-medium mb-1 flex items-center gap-2">
        <BookOpen size={14} className="text-xogun-accent" aria-hidden="true" /> {tx("Explicacións que faltan")}
      </h2>
      <p className="text-[11px] text-xogun-muted mb-2">
        {items.length === 1
          ? tx("1 xogo das próximas quedadas non ten explicación nin vídeo.")
          : tx("{0} xogos das próximas quedadas non teñen explicación nin vídeo.", items.length)}
        {' '}{isAdmin ? tx("Unhas liñas axudan a quen non o xogou.") : tx("Se a escribes, un admin revísaa antes de publicala.")}
      </p>
      <ul className="space-y-1">
        {shown.map(({ game, session }) => (
          <li key={game.id}>
            <button type="button" onClick={() => navigate(editGuidePath(game.id))}
              className="w-full flex items-center gap-3 -mx-2 px-2 py-2 rounded-lg hover:bg-xogun-surface transition-colors text-left">
              {game.images?.[0]
                ? <img src={game.images[0]} alt="" loading="lazy" decoding="async" className="w-9 h-9 rounded object-cover flex-shrink-0" />
                : <span className="w-9 h-9 rounded bg-xogun-surface flex items-center justify-center flex-shrink-0" aria-hidden="true">🎲</span>}
              <span className="flex-1 min-w-0">
                <span className="block text-sm truncate">{game.name}</span>
                <span className="block text-[11px] text-xogun-green truncate first-letter:uppercase">{fmtWhen(session.planned_at)}</span>
              </span>
              <span className="flex items-center gap-0.5 text-xs text-xogun-accent flex-shrink-0">
                {tx("Escribila")} <ChevronRight size={14} aria-hidden="true" />
              </span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length < items.length && (
        <button type="button" onClick={() => setAll(true)} className="btn-ghost text-xs mt-1">{tx("Ver {0} máis", items.length - shown.length)}</button>
      )}
    </section>
  )
}
