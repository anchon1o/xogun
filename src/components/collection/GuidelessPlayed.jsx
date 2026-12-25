import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, ChevronRight } from 'lucide-react'
import { tx } from '../../i18n'
import { hasVideo, editGuidePath } from '../../lib/missingGuides'
import { useGuideIds } from '../../lib/missingData'

const AT_HOME = ['owned', 'favorite']
const SHOWN = 5

/**
 * Plan 43.2 · En Estatísticas, «Os teus xogos sen explicación»: os que tes na casa (sen
 * expansións) que non teñen explicación «Como se xoga» nin vídeo, primeiro os que máis sacas
 * á mesa (veces xogado). «Escribila» abre o formulario na sección «Como se xoga»
 * (`/catalogo?editar=<id>`; se non es admin vai como suxestión). Sen ningún, non sae.
 */
export default function GuidelessPlayed({ collection, isAdmin, onOpen }) {
  const navigate = useNavigate()
  const [all, setAll] = useState(false)
  const home = useMemo(() => collection.filter(e => e.games && AT_HOME.includes(e.status) && !e.games.base_game_id), [collection])
  const guideIds = useGuideIds(home.map(e => e.games.id), home.length > 0)

  const items = useMemo(() => {
    if (!guideIds) return []
    return home
      .filter(e => !guideIds.has(e.games.id) && !hasVideo(e.games))
      .sort((a, b) => (b.times_played || 0) - (a.times_played || 0) || a.games.name.localeCompare(b.games.name))
  }, [home, guideIds])

  if (!items.length) return null
  const shown = all || items.length <= SHOWN + 1 ? items : items.slice(0, SHOWN)

  return (
    <section className="card" aria-labelledby="guideless-title">
      <div className="flex items-baseline justify-between gap-2 mb-1">
        <h2 id="guideless-title" className="label flex items-center gap-1.5 mb-0">
          <BookOpen size={11} aria-hidden="true" /> {tx("Os teus xogos sen explicación")}
        </h2>
        <span className="text-xs text-xogun-muted">{items.length}</span>
      </div>
      <p className="text-[11px] text-xogun-muted mb-2">
        {tx("Non teñen «Como se xoga» nin vídeo. Primeiro os que máis sacas á mesa: unhas liñas axudan a quen non os xogou.")}
        {!isAdmin && <> {tx("Se a escribes, un admin revísaa antes de publicala.")}</>}
      </p>
      <ul className="space-y-1">
        {shown.map(e => (
          <li key={e.game_id || e.games.id} className="flex items-center gap-3 -mx-2 px-2 py-1.5 rounded-lg hover:bg-xogun-surface transition-colors">
            <button type="button" onClick={() => onOpen?.(e.games)} className="flex items-center gap-3 flex-1 min-w-0 text-left">
              {e.games.images?.[0]
                ? <img src={e.games.images[0]} alt="" loading="lazy" decoding="async" className="w-9 h-9 rounded object-cover flex-shrink-0" />
                : <span className="w-9 h-9 rounded bg-xogun-surface flex items-center justify-center flex-shrink-0" aria-hidden="true">🎲</span>}
              <span className="flex-1 min-w-0">
                <span className="block text-sm truncate">{e.games.name}</span>
                <span className="block text-[11px] text-xogun-muted">
                  {e.times_played > 0
                    ? (e.times_played === 1 ? tx("Xogado 1 vez") : tx("Xogado {0} veces", e.times_played))
                    : tx("Sen xogar aínda")}
                </span>
              </span>
            </button>
            <button type="button" onClick={() => navigate(editGuidePath(e.games.id))}
              aria-label={tx("Escribir a explicación de {0}", e.games.name)}
              className="flex items-center gap-0.5 text-xs text-xogun-accent flex-shrink-0 py-2 pl-1 hover:underline">
              {tx("Escribila")} <ChevronRight size={14} aria-hidden="true" />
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
